from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from typing import Optional
import requests
from urllib.parse import urlencode
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.schemas.user_schema import UserCreate, UserResponse, UserLogin
from app.models.user import User
from app.db.deps import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.core import config
from app.core.firebase_verify import verify_firebase_id_token

router = APIRouter(prefix="/auth", tags=["Auth"])


class GoogleExchangeRequest(BaseModel):
    code: str
    redirect_uri: Optional[str] = None


class GoogleStartRequest(BaseModel):
    redirect_uri: Optional[str] = None


class FirebaseLoginRequest(BaseModel):
    id_token: str


# ── SIGNUP ──────────────────────────────────────────────────────
@router.post("/signup", response_model=UserResponse)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    base_username = user.email.split("@")[0].lower().replace(".", "_").replace("+", "_")
    candidate = base_username
    suffix = 1
    while db.query(User).filter(User.username == candidate).first():
        suffix += 1
        candidate = f"{base_username}{suffix}"

    new_user = User(
        email=user.email,
        username=candidate,
        password=hash_password(user.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


# ── LOGIN ────────────────────────────────────────────────────────
@router.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    identifier = user.identifier
    existing_user = (
        db.query(User)
        .filter((User.email == identifier) | (User.username == identifier))
        .first()
    )
    if not existing_user or not existing_user.password:
        raise HTTPException(status_code=400, detail="Invalid identifier or password")
    if not verify_password(user.password, existing_user.password):
        raise HTTPException(status_code=400, detail="Invalid identifier or password")

    token = create_access_token({"sub": str(existing_user.id)})
    return {"access_token": token, "token_type": "bearer"}


# ── ME ───────────────────────────────────────────────────────────
@router.get("/me")
def get_me(db: Session = Depends(get_db), user_id: str = Depends(get_current_user)):
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "message": "Authenticated user",
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
    }


# ── GOOGLE OAUTH ─────────────────────────────────────────────────
@router.get("/google/start")
def google_start(redirect_uri: Optional[str] = None):
    if not config.GOOGLE_CLIENT_ID or not config.GOOGLE_CLIENT_SECRET:
        return RedirectResponse(f"{config.FRONTEND_URL}/?error=oauth_not_configured")

    callback_uri = redirect_uri or config.GOOGLE_REDIRECT_URI
    params = {
        "client_id": config.GOOGLE_CLIENT_ID,
        "response_type": "code",
        "scope": "openid email profile",
        "redirect_uri": callback_uri,
        "access_type": "offline",
        "prompt": "select_account",
    }
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}")


@router.post("/google/exchange")
def google_exchange(payload: GoogleExchangeRequest, db: Session = Depends(get_db)):
    code = payload.code
    if not code:
        raise HTTPException(status_code=400, detail="Missing code from Google")

    callback_uri = payload.redirect_uri or config.GOOGLE_REDIRECT_URI
    token_resp = requests.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": config.GOOGLE_CLIENT_ID,
            "client_secret": config.GOOGLE_CLIENT_SECRET,
            "redirect_uri": callback_uri,
            "grant_type": "authorization_code",
        },
    )
    token_json = token_resp.json()
    id_token = token_json.get("id_token")
    if not id_token:
        raise HTTPException(status_code=400, detail="Failed to obtain id_token from Google")

    info_resp = requests.get("https://oauth2.googleapis.com/tokeninfo", params={"id_token": id_token})
    info = info_resp.json()
    email = info.get("email")
    name = info.get("name") or (email.split("@")[0] if email else "user")
    if not email:
        raise HTTPException(status_code=400, detail="Google account has no email")
    if not email.lower().endswith("@gmail.com"):
        return RedirectResponse(f"{config.FRONTEND_URL}/?error=invalid_email_domain")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        base = (name or email.split("@")[0]).lower().replace(" ", "_")
        candidate = base
        i = 1
        while db.query(User).filter(User.username == candidate).first():
            i += 1
            candidate = f"{base}{i}"
        user = User(email=email, username=candidate, password=None)
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer"}


# ── FIREBASE LOGIN ────────────────────────────────────────────────
@router.post("/firebase-login")
def firebase_login(payload: FirebaseLoginRequest, db: Session = Depends(get_db)):
    """
    Accepts a Firebase ID token from the frontend,
    verifies it against Google's public keys,
    and returns our own JWT so the rest of the app works normally.
    """
    if not payload.id_token or not payload.id_token.strip():
        raise HTTPException(status_code=400, detail="id_token is required and cannot be empty.")

    # verify_firebase_id_token raises HTTPException 401 on failure
    try:
        decoded = verify_firebase_id_token(payload.id_token)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=401, detail=f"Firebase verification error: {exc}")

    email: str = decoded.get("email", "")
    uid: str   = decoded.get("uid", "")
    name: str  = decoded.get("name") or (email.split("@")[0] if email else "user")

    if not email:
        raise HTTPException(status_code=400, detail="Firebase account has no email address.")

    # Find or create user
    user = db.query(User).filter(User.email == email).first()
    if not user:
        base = (name or email.split("@")[0]).lower().replace(" ", "_")
        candidate = base
        i = 1
        while db.query(User).filter(User.username == candidate).first():
            i += 1
            candidate = f"{base}{i}"
        user = User(email=email, username=candidate, password=None)
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": str(user.id), "firebase_uid": uid})
    return {"access_token": token, "token_type": "bearer"}


# ── USERNAME CHECK ────────────────────────────────────────────────
@router.get("/check-username")
def check_username(username: Optional[str] = None, db: Session = Depends(get_db)):
    if not username:
        raise HTTPException(status_code=400, detail="Missing username")
    exists = db.query(User).filter(User.username == username).first() is not None
    return {"available": not exists}


# ── DEBUG ─────────────────────────────────────────────────────────
@router.get("/debug")
def auth_debug():
    import os
    google_configured = bool(config.GOOGLE_CLIENT_ID and config.GOOGLE_CLIENT_SECRET)
    firebase_configured = bool(os.getenv("FIREBASE_PROJECT_ID"))
    return {
        "google_configured": google_configured,
        "google_client_id_present": bool(config.GOOGLE_CLIENT_ID),
        "google_redirect_uri": config.GOOGLE_REDIRECT_URI,
        "frontend_url": config.FRONTEND_URL,
        "firebase_project_id_set": firebase_configured,
    }