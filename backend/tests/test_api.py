import os
import shutil
import sys
import tempfile
import time
import types
import unittest
from unittest.mock import patch

from bson import ObjectId
from fastapi.testclient import TestClient

# Ensure backend/ is importable and required env vars exist before importing app modules
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault("JWT_SECRET", "test-secret-key-at-least-32-characters-long")
os.environ.setdefault("GEMINI_API_KEY", "test-gemini-key")


class FakeInsertResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id


class FakeDeleteResult:
    def __init__(self, deleted_count):
        self.deleted_count = deleted_count


class FakeCursor:
    def __init__(self, docs):
        self._docs = list(docs)

    def sort(self, key, direction):
        reverse = direction < 0
        self._docs.sort(key=lambda d: d.get(key, ""), reverse=reverse)
        return self

    def __iter__(self):
        return iter(self._docs)


class InMemoryCollection:
    def __init__(self):
        self.docs = []

    def clear(self):
        self.docs.clear()

    def _matches(self, doc, query):
        for k, v in query.items():
            if doc.get(k) != v:
                return False
        return True

    def find_one(self, query):
        for doc in self.docs:
            if self._matches(doc, query):
                return dict(doc)
        return None

    def find(self, query=None):
        query = query or {}
        return FakeCursor([dict(d) for d in self.docs if self._matches(d, query)])

    def insert_one(self, doc):
        stored = dict(doc)
        stored.setdefault("_id", ObjectId())
        self.docs.append(stored)
        return FakeInsertResult(stored["_id"])

    def insert_many(self, docs):
        ids = []
        for doc in docs:
            doc.setdefault("_id", ObjectId())
            self.docs.append(dict(doc))
            ids.append(doc["_id"])
        return ids

    def find_one_and_update(self, query, update, return_document=None):
        for doc in self.docs:
            if self._matches(doc, query):
                if "$set" in update:
                    doc.update(update["$set"])
                return dict(doc)
        return None

    def delete_one(self, query):
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, query):
                self.docs.pop(idx)
                return FakeDeleteResult(1)
        return FakeDeleteResult(0)


# Stub mongo module before importing main/routes so tests never hit external MongoDB
fake_mongo = types.ModuleType("mongo")
fake_mongo.users_collection = InMemoryCollection()
fake_mongo.transactions_collection = InMemoryCollection()
fake_mongo.feedback_collection = InMemoryCollection()
sys.modules["mongo"] = fake_mongo

import main  # noqa: E402
from ml import pipeline, predict  # noqa: E402
from routes import categorize as categorize_route  # noqa: E402


class FinanceDashboardTests(unittest.TestCase):
    def setUp(self):
        fake_mongo.users_collection.clear()
        fake_mongo.transactions_collection.clear()
        fake_mongo.feedback_collection.clear()
        with categorize_route._jobs_lock:
            categorize_route._retrain_jobs.clear()
        with predict._lock:
            predict._user_models.clear()
        os.environ.pop("ADMIN_USER_ID", None)
        self.client = TestClient(main.app)

    def _signup_user(self, client, name="Test User", email="test@example.com", password="password123"):
        return client.post(
            "/api/auth/signup",
            json={"name": name, "email": email, "password": password},
        )

    def test_auth_cookies_and_refresh_rotation(self):
        res = self._signup_user(self.client)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["email"], "test@example.com")
        self.assertNotIn("token", body)
        self.assertIn("access_token", self.client.cookies)
        self.assertIn("refresh_token", self.client.cookies)

        # Cookie-based /auth/me works
        me_res = self.client.get("/api/auth/me")
        self.assertEqual(me_res.status_code, 200)
        self.assertEqual(me_res.json()["name"], "Test User")

        # Refresh works with HttpOnly refresh_token cookie
        refresh_res = self.client.post("/api/auth/refresh")
        self.assertEqual(refresh_res.status_code, 200)
        self.assertIn("access_token", self.client.cookies)

        # Logout clears session
        logout_res = self.client.post("/api/auth/logout")
        self.assertEqual(logout_res.status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.client.post("/api/auth/refresh").status_code, 401)

    def test_categorize_and_upload_require_auth(self):
        cat_res = self.client.post("/api/categorize", json={"description": "SWIGGY ORDER"})
        self.assertEqual(cat_res.status_code, 401)

        upload_res = self.client.post(
            "/api/upload",
            files={"file": ("stmt.csv", b"Date,Description,Amount\n2026-01-01,Swiggy,250\n", "text/csv")},
        )
        self.assertEqual(upload_res.status_code, 401)

    def test_authenticated_categorize_upload_and_parse(self):
        self._signup_user(self.client)

        cat_res = self.client.post("/api/categorize", json={"description": "SWIGGY ORDER"})
        self.assertEqual(cat_res.status_code, 200)
        self.assertEqual(cat_res.json()["category"], "Food")

        csv_bytes = b"Date,Description,Amount\n2026-10-01,Uber Ride,-240\n2026-10-02,Monthly Paycheck,50000\n"
        upload_res = self.client.post(
            "/api/upload",
            files={"file": ("stmt.csv", csv_bytes, "text/csv")},
        )
        self.assertEqual(upload_res.status_code, 200)
        self.assertEqual(upload_res.json()["columns"], ["Date", "Description", "Amount"])

        parse_res = self.client.post(
            "/api/parse?date_col=Date&desc_col=Description&amount_col=Amount",
            files={"file": ("stmt.csv", csv_bytes, "text/csv")},
        )
        self.assertEqual(parse_res.status_code, 200)
        parsed = parse_res.json()
        self.assertEqual(parsed["total_transactions"], 2)
        self.assertTrue(all(isinstance(t["id"], str) for t in parsed["transactions"]))

    def test_transaction_invalid_objectid_and_delete_404(self):
        self._signup_user(self.client)

        bad_put = self.client.put(
            "/api/transactions/not-a-valid-id",
            json={"amount": -100, "category": "Food", "description": "Coffee", "date": "2026-11-01"},
        )
        self.assertEqual(bad_put.status_code, 400)

        bad_del = self.client.delete("/api/transactions/not-a-valid-id")
        self.assertEqual(bad_del.status_code, 400)

        missing_oid = str(ObjectId())
        missing_del = self.client.delete(f"/api/transactions/{missing_oid}")
        self.assertEqual(missing_del.status_code, 404)

        missing_put = self.client.put(
            f"/api/transactions/{missing_oid}",
            json={"amount": -100, "category": "Food", "description": "Coffee", "date": "2026-11-01"},
        )
        self.assertEqual(missing_put.status_code, 404)

        # Valid create -> update -> delete lifecycle
        created = self.client.post(
            "/api/transactions",
            json={"amount": -250, "category": "Food", "description": "Zomato", "date": "2026-11-01"},
        )
        self.assertEqual(created.status_code, 200)
        tx_id = created.json()["id"]

        updated = self.client.put(
            f"/api/transactions/{tx_id}",
            json={"amount": -300, "category": "Food", "description": "Zomato Pro", "date": "2026-11-01"},
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["amount"], -300)

        deleted = self.client.delete(f"/api/transactions/{tx_id}")
        self.assertEqual(deleted.status_code, 200)
        # Deleting again must return 404
        self.assertEqual(self.client.delete(f"/api/transactions/{tx_id}").status_code, 404)

    def test_retrain_requires_configured_admin_and_runs_isolated_per_user_in_background(self):
        self._signup_user(self.client, name="Admin", email="admin@example.com")
        admin_id = self.client.get("/api/auth/me").json()["id"]

        # Fail-closed when ADMIN_USER_ID is unset
        denied = self.client.post("/api/retrain")
        self.assertEqual(denied.status_code, 403)

        # Fail when ADMIN_USER_ID is another user
        os.environ["ADMIN_USER_ID"] = str(ObjectId())
        self.assertEqual(self.client.post("/api/retrain").status_code, 403)

        # Set admin_id and submit 5 feedback entries for a unique custom merchant
        os.environ["ADMIN_USER_ID"] = admin_id
        for _ in range(5):
            fb = self.client.post(
                "/api/feedback",
                json={"description": "XYZUNIQUECUSTOMMERCHANT", "category": "Personal Care"},
            )
            self.assertEqual(fb.status_code, 200)

        temp_models_dir = tempfile.mkdtemp()
        try:
            with patch.object(pipeline, "USER_MODELS_DIR", temp_models_dir):
                retrain_res = self.client.post("/api/retrain")
                self.assertEqual(retrain_res.status_code, 202)
                self.assertEqual(retrain_res.json()["status"], "queued")

                # Poll background job until completion
                status_data = {}
                for _ in range(50):
                    status_res = self.client.get("/api/retrain/status")
                    self.assertEqual(status_res.status_code, 200)
                    status_data = status_res.json()
                    if status_data.get("status") in ("completed", "failed"):
                        break
                    time.sleep(0.1)

                self.assertEqual(status_data.get("status"), "completed", msg=status_data)
                user_model_file = pipeline.get_user_model_path(admin_id)
                self.assertTrue(os.path.exists(user_model_file))

                # Another user's prediction still uses base model (not polluted by admin_id)
                other_client = TestClient(main.app)
                self._signup_user(other_client, name="Other", email="other@example.com")
                other_id = other_client.get("/api/auth/me").json()["id"]
                self.assertFalse(os.path.exists(pipeline.get_user_model_path(other_id)))
        finally:
            shutil.rmtree(temp_models_dir, ignore_errors=True)

    def test_ml_pipeline_fallback_when_excel_missing(self):
        temp_data_dir = tempfile.mkdtemp()
        try:
            shutil.copy(
                os.path.join(pipeline.DATA_DIR, pipeline.CSV_NAME),
                os.path.join(temp_data_dir, pipeline.CSV_NAME),
            )
            df, meta = pipeline.load_base_dataset(data_dir=temp_data_dir)
            self.assertFalse(meta["excel_loaded"])
            self.assertEqual(meta["csv_rows"], 105)
            self.assertEqual(len(df), 105)
            model, metrics = pipeline.evaluate_and_train(df)
            self.assertGreater(metrics["stratified_split_accuracy"], 0)
            self.assertIn(model.predict(["SWIGGY ORDER"])[0], metrics["categories"])
        finally:
            shutil.rmtree(temp_data_dir, ignore_errors=True)

    def test_cors_origins_configured_from_env(self):
        cors_middleware = next(
            m for m in main.app.user_middleware if m.cls.__name__ == "CORSMiddleware"
        )
        self.assertTrue(cors_middleware.kwargs["allow_credentials"])
        self.assertIn("http://localhost:5173", cors_middleware.kwargs["allow_origins"])


if __name__ == "__main__":
    unittest.main(verbosity=2)

