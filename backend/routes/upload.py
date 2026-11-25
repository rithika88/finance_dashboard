import io

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from ml.predict import predict_category
from mongo import transactions_collection
from routes.auth_routes import get_current_user

router = APIRouter()


@router.post("/upload")
async def upload_statement(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user),
):
    contents = await file.read()
    df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    df.columns = [col.strip() for col in df.columns]

    return {
        "filename": file.filename,
        "columns": list(df.columns),
        "preview": df.head(3).fillna("").to_dict(orient="records"),
    }


@router.post("/parse")
async def parse_statement(
    file: UploadFile = File(...),
    date_col: str = "",
    desc_col: str = "",
    amount_col: str = "",
    user_id: str = Depends(get_current_user),
):
    contents = await file.read()
    df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    df.columns = [col.strip() for col in df.columns]

    for col in (date_col, desc_col, amount_col):
        if col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing column: {col}")

    docs = []
    for _, row in df.iterrows():
        description = str(row[desc_col]).strip()
        docs.append({
            "date": str(row[date_col]).strip(),
            "description": description,
            "amount": float(row[amount_col]),
            "category": predict_category(description, user_id=user_id),
            "user_id": user_id,
        })

    serialized = []
    if docs:
        transactions_collection.insert_many(docs)
        serialized = [
            {
                "id": str(doc["_id"]),
                "date": doc["date"],
                "description": doc["description"],
                "amount": doc["amount"],
                "category": doc["category"],
            }
            for doc in docs
        ]

    return {
        "total_transactions": len(serialized),
        "transactions": serialized,
    }
