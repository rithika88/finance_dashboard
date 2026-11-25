from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from pymongo import ReturnDocument

from mongo import transactions_collection
from routes.auth_routes import get_current_user

router = APIRouter()


class Transaction(BaseModel):
    amount: float
    category: str
    description: str
    date: str


def _parse_object_id(transaction_id: str) -> ObjectId:
    if not ObjectId.is_valid(transaction_id):
        raise HTTPException(status_code=400, detail="Invalid transaction ID")
    return ObjectId(transaction_id)


def serialize(t):
    return {
        "id": str(t["_id"]),
        "amount": t["amount"],
        "category": t["category"],
        "description": t["description"],
        "date": t["date"],
    }


@router.get("/transactions")
def get_transactions(user_id: str = Depends(get_current_user)):
    transactions = list(transactions_collection.find({"user_id": user_id}).sort("date", -1))
    return [serialize(t) for t in transactions]


@router.post("/transactions")
def create_transaction(transaction: Transaction, user_id: str = Depends(get_current_user)):
    data = transaction.model_dump()
    data["user_id"] = user_id
    result = transactions_collection.insert_one(data)
    new_transaction = transactions_collection.find_one({"_id": result.inserted_id})
    return serialize(new_transaction)


@router.put("/transactions/{transaction_id}")
def update_transaction(
    transaction_id: str,
    transaction: Transaction,
    user_id: str = Depends(get_current_user),
):
    oid = _parse_object_id(transaction_id)
    updated = transactions_collection.find_one_and_update(
        {"_id": oid, "user_id": user_id},
        {"$set": transaction.model_dump()},
        return_document=ReturnDocument.AFTER,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return serialize(updated)


@router.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: str, user_id: str = Depends(get_current_user)):
    oid = _parse_object_id(transaction_id)
    result = transactions_collection.delete_one({"_id": oid, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"message": "Deleted successfully"}
