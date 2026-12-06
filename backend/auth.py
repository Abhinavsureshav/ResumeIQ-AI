import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from fastapi import HTTPException, Security
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer

load_dotenv()

API_KEY = os.getenv("RESUMEIQ_API_KEY")
AUTH_SECRET = os.getenv("RESUMEIQ_AUTH_SECRET")
USER_DB_PATH = Path(
    os.getenv("RESUMEIQ_USER_DB_PATH", str(Path(__file__).resolve().parent / "users.db"))
)

USER_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60   # 7 days
GUEST_TOKEN_TTL_SECONDS = 24 * 60 * 60      # 24 hours

api_key_header = APIKeyHeader(
    name="X-API-Key",
    auto_error=False
)

bearer_scheme = HTTPBearer(auto_error=False)


def _get_signing_key() -> bytes:
    if AUTH_SECRET:
        return hashlib.sha256(AUTH_SECRET.encode("utf-8")).digest()
    if API_KEY:
        return hashlib.sha256(f"resumeiq-session-v1:{API_KEY}".encode("utf-8")).digest()
    raise HTTPException(
        status_code=503,
        detail="API authentication is not configured"
    )


def _init_user_db() -> None:
    with sqlite3.connect(USER_DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            )
            """
        )
        conn.commit()


def _hash_password(password: str, salt_hex: Optional[str] = None) -> str:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"{salt.hex()}:{derived.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, expected_hex = stored_hash.split(":", 1)
        computed = _hash_password(password, salt_hex=salt_hex)
        return secrets.compare_digest(computed.encode("utf-8"), stored_hash.encode("utf-8"))
    except Exception:
        return False


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_access_token(
    sub: str,
    role: str,
    name: str,
    email: Optional[str] = None,
    ttl_seconds: int = USER_TOKEN_TTL_SECONDS,
) -> str:
    signing_key = _get_signing_key()
    now = int(time.time())
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload_dict: Dict[str, Any] = {
        "sub": sub,
        "role": role,
        "name": name,
        "iat": now,
        "exp": now + ttl_seconds,
    }
    if email:
        payload_dict["email"] = email
    payload = _b64url_encode(json.dumps(payload_dict, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("ascii")
    signature = hmac.new(signing_key, signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(signature)}"


def verify_access_token(token: str) -> Dict[str, Any]:
    signing_key = _get_signing_key()
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Invalid session token")

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(signing_key, signing_input, hashlib.sha256).digest()

    try:
        actual_sig = _b64url_decode(sig_b64)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid session token signature")

    if not secrets.compare_digest(expected_sig, actual_sig):
        raise HTTPException(status_code=401, detail="Invalid session token signature")

    try:
        claims = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Malformed session token")

    if not isinstance(claims, dict) or not claims.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid session token claims")

    exp = claims.get("exp")
    if not isinstance(exp, int) or exp < int(time.time()):
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again.")

    return claims


def register_user(name: str, email: str, password: str) -> Dict[str, Any]:
    _init_user_db()
    clean_name = name.strip()
    clean_email = email.strip().lower()
    user_id = f"usr_{uuid.uuid4().hex[:16]}"
    password_hash = _hash_password(password)
    now = int(time.time())

    try:
        with sqlite3.connect(USER_DB_PATH) as conn:
            conn.execute(
                "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                (user_id, clean_name, clean_email, password_hash, now),
            )
            conn.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    token = create_access_token(
        sub=user_id,
        role="user",
        name=clean_name,
        email=clean_email,
        ttl_seconds=USER_TOKEN_TTL_SECONDS,
    )
    return {
        "status": "success",
        "token_type": "bearer",
        "access_token": token,
        "expires_in": USER_TOKEN_TTL_SECONDS,
        "user": {
            "id": user_id,
            "name": clean_name,
            "email": clean_email,
            "role": "user",
        },
    }


def authenticate_user(email: str, password: str) -> Dict[str, Any]:
    _init_user_db()
    clean_email = email.strip().lower()

    with sqlite3.connect(USER_DB_PATH) as conn:
        row = conn.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?",
            (clean_email,),
        ).fetchone()

    if not row or not _verify_password(password, row[3]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user_id, name, stored_email, _ = row
    token = create_access_token(
        sub=user_id,
        role="user",
        name=name,
        email=stored_email,
        ttl_seconds=USER_TOKEN_TTL_SECONDS,
    )
    return {
        "status": "success",
        "token_type": "bearer",
        "access_token": token,
        "expires_in": USER_TOKEN_TTL_SECONDS,
        "user": {
            "id": user_id,
            "name": name,
            "email": stored_email,
            "role": "user",
        },
    }


def create_guest_session() -> Dict[str, Any]:
    guest_id = f"guest_{uuid.uuid4().hex[:16]}"
    token = create_access_token(
        sub=guest_id,
        role="guest",
        name="Guest User",
        email=None,
        ttl_seconds=GUEST_TOKEN_TTL_SECONDS,
    )
    return {
        "status": "success",
        "token_type": "bearer",
        "access_token": token,
        "expires_in": GUEST_TOKEN_TTL_SECONDS,
        "user": {
            "id": guest_id,
            "name": "Guest User",
            "email": None,
            "role": "guest",
        },
    }


def verify_auth(
    provided_key: Optional[str] = Security(api_key_header),
    bearer: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
) -> Dict[str, Any]:
    # Ensure auth is configured on the server
    _get_signing_key()

    if bearer and bearer.credentials:
        claims = verify_access_token(bearer.credentials)
        return {
            "auth_type": "bearer",
            "sub": claims.get("sub"),
            "role": claims.get("role", "user"),
            "name": claims.get("name"),
            "email": claims.get("email"),
        }

    if provided_key:
        if not API_KEY:
            raise HTTPException(
                status_code=503,
                detail="API key authentication is not configured"
            )
        if not secrets.compare_digest(
            provided_key.encode("utf-8"),
            API_KEY.encode("utf-8")
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid or missing API key"
            )
        return {
            "auth_type": "api_key",
            "sub": "developer",
            "role": "developer",
            "name": "Developer Key",
            "email": None,
        }

    raise HTTPException(
        status_code=401,
        detail="Authentication required. Sign in or start a guest session."
    )


# Backwards-compatible alias for existing imports
verify_api_key = verify_auth
