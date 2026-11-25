from pymongo import MongoClient
from dotenv import load_dotenv
import os

load_dotenv()

MONGO_URI = os.environ.get("MONGO_URI") or "mongodb://127.0.0.1:27017"

try:
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
    client.admin.command('ping')
except Exception as e:
    print(f"[MongoDB] Notice: Remote URI connection failed ({e}). Falling back to local MongoDB at mongodb://127.0.0.1:27017")
    client = MongoClient("mongodb://127.0.0.1:27017", serverSelectionTimeoutMS=2000)

db = client["finance_dashboard"]
transactions_collection = db["transactions"]
users_collection = db["users"]
feedback_collection = db["ml_feedback"]
