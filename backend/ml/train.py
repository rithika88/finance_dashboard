import os
import sys

# Ensure backend/ is importable when invoked as `python ml/train.py`
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from ml.pipeline import BASE_MODEL_PATH, evaluate_and_train, load_base_dataset, save_model


def main():
    df, meta = load_base_dataset()
    print(
        f"Loaded {meta['total_rows']} samples "
        f"(excel={meta['excel_rows']}, csv={meta['csv_rows']}, "
        f"unique descriptions={meta['unique_descriptions']})"
    )
    if not meta["excel_loaded"]:
        print("⚠️  Excel dataset missing; trained on transactions.csv only. Run ml/download_data.py for full dataset.")

    model, metrics = evaluate_and_train(df)
    print(f"Categories ({len(metrics['categories'])}): {metrics['categories']}")
    print("\n=== Stratified 80/20 Evaluation ===")
    print(f"Stratified split accuracy: {metrics['stratified_split_accuracy']}%")
    print(metrics["classification_report"])

    if metrics["stratified_cv_mean"] is not None:
        print(
            f"5-Fold Stratified CV: {metrics['stratified_cv_mean']}% "
            f"(±{metrics['stratified_cv_std']}%)"
        )
    if metrics["group_cv_mean"] is not None:
        print(
            f"5-Fold GroupKFold (unseen descriptions): {metrics['group_cv_mean']}% "
            f"(±{metrics['group_cv_std']}%)"
        )

    saved_path = save_model(model, BASE_MODEL_PATH)
    print(f"✅ Model saved to {saved_path}")


if __name__ == "__main__":
    main()
