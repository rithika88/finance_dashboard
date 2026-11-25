from concurrent.futures import ThreadPoolExecutor
import os
import threading
import uuid
from typing import Dict

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from ml.pipeline import (
    evaluate_and_train,
    get_user_model_path,
    load_base_dataset,
    save_model,
)
from ml.predict import predict_category, reload_model
from mongo import feedback_collection
from routes.auth_routes import get_current_user

router = APIRouter()

_executor = ThreadPoolExecutor(max_workers=1)
_jobs_lock = threading.Lock()
_retrain_jobs: Dict[str, dict] = {}


class Transaction(BaseModel):
    description: str


class Feedback(BaseModel):
    description: str
    category: str


@router.post("/categorize")
def categorize(transaction: Transaction, user_id: str = Depends(get_current_user)):
    category = predict_category(transaction.description, user_id=user_id)
    return {"description": transaction.description, "category": category}


@router.post("/feedback")
def submit_feedback(feedback: Feedback, user_id: str = Depends(get_current_user)):
    feedback_collection.insert_one({
        "description": feedback.description.strip().upper(),
        "category": feedback.category.strip(),
        "user_id": user_id,
    })
    return {"message": "Feedback recorded"}


def _run_retrain_job(job_id: str, user_id: str, feedback_docs: list) -> None:
    try:
        df_base, _ = load_base_dataset()
        df_feedback = pd.DataFrame([
            {
                "description": str(f["description"]).strip().upper(),
                "category": str(f["category"]).strip(),
            }
            for f in feedback_docs
        ])
        df_combined = (
            pd.concat([df_base, df_feedback], ignore_index=True)
            .drop_duplicates()
        )

        model, metrics = evaluate_and_train(df_combined)
        user_model_path = get_user_model_path(user_id)
        save_model(model, user_model_path)
        reload_model(user_id=user_id)

        message = (
            f"Personal model retrained on {len(df_combined)} unique examples "
            f"({len(feedback_docs)} from your feedback). "
            f"Stratified split accuracy: {metrics['stratified_split_accuracy']}%"
        )
        with _jobs_lock:
            _retrain_jobs[user_id] = {
                "job_id": job_id,
                "status": "completed",
                "message": message,
                "metrics": {
                    "samples": metrics["samples"],
                    "unique_descriptions": metrics["unique_descriptions"],
                    "stratified_split_accuracy": metrics["stratified_split_accuracy"],
                    "stratified_cv_mean": metrics["stratified_cv_mean"],
                    "group_cv_mean": metrics["group_cv_mean"],
                },
            }
    except Exception as exc:
        with _jobs_lock:
            _retrain_jobs[user_id] = {
                "job_id": job_id,
                "status": "failed",
                "message": f"Retraining failed: {exc}",
            }


@router.post("/retrain", status_code=status.HTTP_202_ACCEPTED)
def retrain_model(user_id: str = Depends(get_current_user)):
    admin_id = os.environ.get("ADMIN_USER_ID", "").strip()
    if not admin_id or user_id != admin_id:
        raise HTTPException(
            status_code=403,
            detail="Only the configured admin can trigger retraining.",
        )

    with _jobs_lock:
        current = _retrain_jobs.get(user_id)
        if current and current.get("status") == "running":
            return {
                "status": "running",
                "job_id": current["job_id"],
                "message": "A retraining job is already running for your model.",
            }

    feedback_docs = list(feedback_collection.find({"user_id": user_id}))
    if len(feedback_docs) < 5:
        return {
            "status": "skipped",
            "message": (
                f"Not enough feedback yet ({len(feedback_docs)}/5 minimum). "
                "Correct more transaction categories first."
            ),
        }

    job_id = str(uuid.uuid4())
    with _jobs_lock:
        _retrain_jobs[user_id] = {
            "job_id": job_id,
            "status": "running",
            "message": "Retraining personal model in background.",
        }

    _executor.submit(_run_retrain_job, job_id, user_id, feedback_docs)
    return {
        "status": "queued",
        "job_id": job_id,
        "message": "Retraining started in background for your personal model.",
    }


@router.get("/retrain/status")
def retrain_status(user_id: str = Depends(get_current_user)):
    with _jobs_lock:
        job = _retrain_jobs.get(user_id)
    if not job:
        return {"status": "idle", "message": "No retraining job has been run in this session."}
    return job
