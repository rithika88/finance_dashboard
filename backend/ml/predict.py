import os
import threading
from typing import Dict, Optional

import joblib

from ml.pipeline import BASE_MODEL_PATH, get_user_model_path

_lock = threading.Lock()
_base_model = joblib.load(BASE_MODEL_PATH)
_user_models: Dict[str, object] = {}


def _get_model_for_user(user_id: Optional[str] = None):
    if not user_id:
        return _base_model

    with _lock:
        if user_id in _user_models:
            return _user_models[user_id]
        try:
            user_path = get_user_model_path(user_id)
        except ValueError:
            return _base_model
        if os.path.exists(user_path):
            loaded = joblib.load(user_path)
            _user_models[user_id] = loaded
            return loaded
    return _base_model


def predict_category(description: str, user_id: Optional[str] = None) -> str:
    """Predict transaction category using the user's personalized model if present, else base model."""
    model = _get_model_for_user(user_id)
    return model.predict([str(description).strip().upper()])[0]


def reload_model(user_id: Optional[str] = None) -> None:
    """Reload base model or a specific user's personalized model into memory."""
    with _lock:
        if user_id:
            user_path = get_user_model_path(user_id)
            if os.path.exists(user_path):
                _user_models[user_id] = joblib.load(user_path)
            else:
                _user_models.pop(user_id, None)
        else:
            global _base_model
            _base_model = joblib.load(BASE_MODEL_PATH)
