import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.auth_routes import router as auth_router
from routes.categorize import router as categorize_router
from routes.insights import router as insights_router
from routes.transactions import router as transactions_router
from routes.upload import router as upload_router

load_dotenv()

DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
cors_origins = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router, prefix="/api")
app.include_router(categorize_router, prefix="/api")
app.include_router(transactions_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(insights_router, prefix="/api")


@app.get("/")
def root():
    return {"message": "Finance Dashboard API is running!"}
