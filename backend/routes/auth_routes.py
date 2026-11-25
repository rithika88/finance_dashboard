import os
from typing import Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr

from auth import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from mongo import users_collection

router = APIRouter()

COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE = os.environ.get("COOKIE_SAMESITE", "lax")


class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def _set_auth_cookies(response: Response, user_id: str) -> None:
    access_token = create_access_token({"sub": user_id})
    refresh_token = create_refresh_token({"sub": user_id})

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/auth",
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(
        key="access_token",
        path="/",
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
    )
    response.delete_cookie(
        key="refresh_token",
        path="/api/auth",
        samesite=COOKIE_SAMESITE,
        secure=COOKIE_SECURE,
    )


@router.post("/auth/signup")
def signup(data: SignupRequest, response: Response):
    existing = users_collection.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_pw = hash_password(data.password)
    result = users_collection.insert_one({
        "name": data.name,
        "email": data.email,
        "password": hashed_pw,
    })
    user_id = str(result.inserted_id)
    _set_auth_cookies(response, user_id)
    return {"name": data.name, "email": data.email}


@router.post("/auth/login")
def login(data: LoginRequest, response: Response):
    user = users_collection.find_one({"email": data.email})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user_id = str(user["_id"])
    _set_auth_cookies(response, user_id)
    return {"name": user["name"], "email": user["email"]}


@router.post("/auth/refresh")
def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        _clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Missing refresh token")

    payload = decode_token(token, expected_type="refresh")
    if not payload or not payload.get("sub"):
        _clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

    user_id = payload["sub"]
    if not ObjectId.is_valid(user_id):
        _clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Invalid user session")

    user = users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        _clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="User no longer exists")

    _set_auth_cookies(response, user_id)
    return {"message": "Token refreshed"}


@router.post("/auth/logout")
def logout(response: Response):
    _clear_auth_cookies(response)
    return {"message": "Logged out"}


def get_current_user(
    request: Request,
    authorization: Optional[str] = Header(None),
) -> str:
    token = request.cookies.get("access_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]

    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    payload = decode_token(token, expected_type="access")
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload["sub"]


@router.get("/auth/me")
def get_me(user_id: str = Depends(get_current_user)):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=401, detail="Invalid user session")
    user = users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}
