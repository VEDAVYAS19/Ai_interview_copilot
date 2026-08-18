"""
firebase_verify.py
Verifies a Firebase ID token without the Admin SDK.
Uses Google's public keys endpoint — no service account needed.
"""
import time
import requests
from jose import jwt, JWTError
from jose.utils import base64url_decode
from fastapi import HTTPException

# Google's public keys for Firebase tokens
_GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
_FIREBASE_ISSUER_PREFIX = "https://securetoken.google.com/"

# Simple in-memory cache so we don't hit Google on every login
_cert_cache: dict = {"keys": {}, "expires_at": 0}


def _get_google_public_keys() -> dict:
    now = time.time()
    if _cert_cache["keys"] and _cert_cache["expires_at"] > now:
        return _cert_cache["keys"]

    resp = requests.get(_GOOGLE_CERTS_URL, timeout=10)
    resp.raise_for_status()

    # Parse Cache-Control max-age for TTL
    ttl = 3600
    cc = resp.headers.get("Cache-Control", "")
    for part in cc.split(","):
        part = part.strip()
        if part.startswith("max-age="):
            try:
                ttl = int(part.split("=")[1])
            except ValueError:
                pass

    _cert_cache["keys"] = resp.json()
    _cert_cache["expires_at"] = now + ttl
    return _cert_cache["keys"]


def verify_firebase_id_token(id_token: str, firebase_project_id: str | None = None) -> dict:
    """
    Verify a Firebase ID token and return the decoded payload.

    Args:
        id_token: The raw Firebase ID token string from the client.
        firebase_project_id: Your Firebase project ID (e.g. "my-app-12345").
                             If None, reads from FIREBASE_PROJECT_ID env var.

    Returns:
        Decoded token payload dict with keys: uid, email, name, etc.

    Raises:
        HTTPException 401 on any verification failure.
    """
    import os
    project_id = firebase_project_id or os.getenv("FIREBASE_PROJECT_ID", "")
    if not project_id:
        raise HTTPException(
            status_code=500,
            detail="FIREBASE_PROJECT_ID not set in environment variables."
        )

    # ── 1. Decode header to get key ID ──────────────────────────
    try:
        header = jwt.get_unverified_header(id_token)
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token header: {e}")

    kid = header.get("kid")
    alg = header.get("alg", "RS256")

    if alg != "RS256":
        raise HTTPException(status_code=401, detail=f"Unexpected algorithm: {alg}")

    # ── 2. Fetch Google public keys ──────────────────────────────
    try:
        certs = _get_google_public_keys()
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Could not fetch Google public keys: {e}")

    if kid not in certs:
        raise HTTPException(status_code=401, detail="Token key ID not found in Google certs.")

    public_key_pem = certs[kid]

    # ── 3. Verify & decode ───────────────────────────────────────
    expected_issuer = f"{_FIREBASE_ISSUER_PREFIX}{project_id}"
    try:
        payload = jwt.decode(
            id_token,
            public_key_pem,
            algorithms=["RS256"],
            audience=project_id,
            issuer=expected_issuer,
            options={"verify_at_hash": False},
        )
    except JWTError as e:
        raise HTTPException(status_code=401, detail=f"Token verification failed: {e}")

    # ── 4. Extra claims check ────────────────────────────────────
    uid = payload.get("sub")
    if not uid:
        raise HTTPException(status_code=401, detail="Token missing 'sub' (uid).")

    exp = payload.get("exp", 0)
    if exp < time.time():
        raise HTTPException(status_code=401, detail="Firebase token has expired.")

    iat = payload.get("iat", 0)
    if iat > time.time() + 300:  # 5 min clock skew tolerance
        raise HTTPException(status_code=401, detail="Token issued in the future.")

    # Normalise: add 'uid' key for convenience
    payload["uid"] = uid
    return payload