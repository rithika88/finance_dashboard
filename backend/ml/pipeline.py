import glob
import logging
import os
from typing import Any, Dict, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import GroupKFold, StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline

logger = logging.getLogger(__name__)

ML_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ML_DIR, "data")
BASE_MODEL_PATH = os.path.join(ML_DIR, "model.pkl")
USER_MODELS_DIR = os.path.join(ML_DIR, "models")
DEFAULT_EXCEL_NAME = "personal_transactions_dashboard_ready (2).xlsx"
CSV_NAME = "transactions.csv"

CATEGORY_MAP: Dict[str, str] = {
    "Restaurants": "Food",
    "Fast Food": "Food",
    "Coffee Shops": "Food",
    "Groceries": "Food",
    "Food & Dining": "Food",
    "Alcohol & Bars": "Food",
    "Gas & Fuel": "Transport",
    "Auto Insurance": "Transport",
    "Movies & Dvds": "Entertainment",
    "Music": "Entertainment",
    "Entertainment": "Entertainment",
    "Television": "Subscriptions",
    "Internet": "Subscriptions",
    "Mobile Phone": "Subscriptions",
    "Shopping": "Shopping",
    "Electronics & Software": "Shopping",
    "Home Improvement": "Shopping",
    "Paycheck": "Income",
    "Credit Card Payment": "Finance",
    "Mortgage & Rent": "Housing",
    "Utilities": "Utilities",
    "Haircut": "Personal Care",
}


def find_excel_dataset(data_dir: str = DATA_DIR) -> Optional[str]:
    """Locate the Kaggle Excel dataset in data_dir, matching default or any .xlsx file."""
    preferred = os.path.join(data_dir, DEFAULT_EXCEL_NAME)
    if os.path.exists(preferred):
        return preferred
    candidates = sorted(glob.glob(os.path.join(data_dir, "*.xlsx")))
    return candidates[0] if candidates else None


def load_base_dataset(data_dir: str = DATA_DIR) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """Load the base training dataset (Kaggle Excel if available + local CSV)."""
    frames = []
    excel_rows = 0
    csv_rows = 0

    excel_path = find_excel_dataset(data_dir)
    if excel_path:
        df1 = pd.read_excel(excel_path)
        df1 = df1[["Description", "Category"]].dropna()
        df1.columns = ["description", "category"]
        df1["category"] = df1["category"].map(CATEGORY_MAP).fillna(df1["category"])
        excel_rows = len(df1)
        frames.append(df1)
    else:
        logger.warning(
            "Excel dataset not found in %s; falling back to %s only. "
            "Run ml/download_data.py to fetch the full Kaggle dataset.",
            data_dir,
            CSV_NAME,
        )

    csv_path = os.path.join(data_dir, CSV_NAME)
    if os.path.exists(csv_path):
        df2 = pd.read_csv(csv_path)[["description", "category"]].dropna()
        csv_rows = len(df2)
        frames.append(df2)

    if not frames:
        raise FileNotFoundError(f"No training datasets found in {data_dir}")

    df = pd.concat(frames, ignore_index=True)
    df["description"] = df["description"].astype(str).str.strip().str.upper()
    df["category"] = df["category"].astype(str).str.strip()
    df = df[df["description"].ne("") & df["category"].ne("")]

    metadata = {
        "excel_loaded": excel_path is not None,
        "excel_rows": excel_rows,
        "csv_rows": csv_rows,
        "total_rows": len(df),
        "unique_descriptions": int(df["description"].nunique()),
    }
    return df, metadata


def build_pipeline() -> Pipeline:
    """Create the TF-IDF + LogisticRegression classification pipeline."""
    return Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), lowercase=True)),
        ("clf", LogisticRegression(max_iter=1000)),
    ])


def evaluate_and_train(df: pd.DataFrame) -> Tuple[Pipeline, Dict[str, Any]]:
    """Evaluate with stratified split + CV + unseen-merchant GroupKFold, then fit final model."""
    X = df["description"]
    y = df["category"]

    class_counts = y.value_counts()
    min_class_count = int(class_counts.min())
    can_stratify = min_class_count >= 2 and len(class_counts) > 1

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y if can_stratify else None,
    )

    eval_model = build_pipeline()
    eval_model.fit(X_train, y_train)
    y_pred = eval_model.predict(X_test)
    stratified_split_accuracy = round(float(accuracy_score(y_test, y_pred)) * 100, 1)
    report = classification_report(y_test, y_pred, zero_division=0)

    stratified_cv_mean = None
    stratified_cv_std = None
    if min_class_count >= 2:
        n_splits = min(5, min_class_count)
        skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)
        scores = cross_val_score(build_pipeline(), X, y, cv=skf)
        stratified_cv_mean = round(float(np.mean(scores)) * 100, 1)
        stratified_cv_std = round(float(np.std(scores)) * 100, 1)

    group_cv_mean = None
    group_cv_std = None
    n_groups = int(X.nunique())
    if n_groups >= 5:
        gkf = GroupKFold(n_splits=5)
        g_scores = cross_val_score(build_pipeline(), X, y, groups=X, cv=gkf)
        group_cv_mean = round(float(np.mean(g_scores)) * 100, 1)
        group_cv_std = round(float(np.std(g_scores)) * 100, 1)

    # Fit final production model on all available examples after out-of-fold evaluation
    final_model = build_pipeline()
    final_model.fit(X, y)

    metrics = {
        "samples": len(df),
        "unique_descriptions": n_groups,
        "categories": sorted(y.unique().tolist()),
        "stratified_split_accuracy": stratified_split_accuracy,
        "stratified_cv_mean": stratified_cv_mean,
        "stratified_cv_std": stratified_cv_std,
        "group_cv_mean": group_cv_mean,
        "group_cv_std": group_cv_std,
        "classification_report": report,
    }
    return final_model, metrics


def get_user_model_path(user_id: str) -> str:
    """Return the safe filesystem path for a user's personalized model."""
    safe_id = "".join(c for c in str(user_id) if c.isalnum() or c in ("-", "_"))
    if not safe_id:
        raise ValueError("Invalid user_id for model path")
    return os.path.join(USER_MODELS_DIR, f"{safe_id}.pkl")


def save_model(model: Pipeline, path: str = BASE_MODEL_PATH) -> str:
    """Persist a trained pipeline atomically to disk."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp_path = f"{path}.tmp"
    joblib.dump(model, tmp_path)
    os.replace(tmp_path, path)
    return path

