"""Signup / login helpers using only the standard library.
Passwords: PBKDF2-SHA256 with a random salt. Login token: HMAC-signed, expires."""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
from typing import Optional

from fastapi import Header, HTTPException

from app import config

PBKDF2_ROUNDS = 200_000
MIN_PASSWORD_LEN = 8
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")


# ---------- passwords ----------
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ROUNDS)
    return f"{PBKDF2_ROUNDS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        rounds, salt_hex, digest_hex = stored.split("$")
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), int(rounds))
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


def check_signup_fields(name: str, email: str, password: str) -> Optional[str]:
    """Return an error message, or None if fine."""
    if not name.strip():
        return "Please enter your name."
    if not EMAIL_RE.match(email.strip()):
        return "Please enter a valid email address."
    if len(password) < MIN_PASSWORD_LEN:
        return f"Password must be at least {MIN_PASSWORD_LEN} characters."
    return None


# ---------- tokens ----------
_secret_lock = threading.Lock()
_secret_cache: Optional[bytes] = None


def _secret() -> bytes:
    """AUTH_SECRET from .env, otherwise a random one saved next to the database."""
    global _secret_cache
    if config.AUTH_SECRET:
        return config.AUTH_SECRET.encode()
    with _secret_lock:
        if _secret_cache is None:
            path = os.path.join(os.path.dirname(os.path.abspath(config.DB_PATH)), ".auth_secret")
            try:
                _secret_cache = open(path, "rb").read().strip()
            except OSError:
                _secret_cache = secrets.token_hex(32).encode()
                try:
                    open(path, "wb").write(_secret_cache)
                except OSError:
                    pass
        return _secret_cache


def _b64(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def _unb64(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def create_token(user_id: str, days: Optional[int] = None, now: Optional[float] = None) -> str:
    exp = int((now if now is not None else time.time()) + (days or config.TOKEN_DAYS) * 86400)
    payload = _b64(json.dumps({"uid": user_id, "exp": exp}).encode())
    sig = _b64(hmac.new(_secret(), payload.encode(), hashlib.sha256).digest())
    return f"{payload}.{sig}"


def verify_token(token: str, now: Optional[float] = None) -> Optional[str]:
    """Return the user id if the token is genuine and not expired, else None."""
    try:
        payload, sig = token.split(".")
        good = _b64(hmac.new(_secret(), payload.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, good):
            return None
        data = json.loads(_unb64(payload))
        if data["exp"] < (now if now is not None else time.time()):
            return None
        return data["uid"]
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        return None


# ---------- slow down password guessing ----------
_fails = {}   # email -> list of failure times
_fails_lock = threading.Lock()
MAX_FAILS, WINDOW_SECONDS = 5, 300


def too_many_failures(email: str, now: Optional[float] = None) -> bool:
    now = now if now is not None else time.time()
    with _fails_lock:
        recent = [t for t in _fails.get(email, []) if now - t < WINDOW_SECONDS]
        _fails[email] = recent
        return len(recent) >= MAX_FAILS


def record_failure(email: str, now: Optional[float] = None):
    with _fails_lock:
        _fails.setdefault(email, []).append(now if now is not None else time.time())


def clear_failures(email: str):
    with _fails_lock:
        _fails.pop(email, None)


# ---------- FastAPI dependency ----------
def current_user_id(authorization: Optional[str] = Header(default=None)) -> str:
    """Use as Depends(current_user_id) on any endpoint that needs a logged-in user."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Please log in.")
    uid = verify_token(authorization[7:].strip())
    if uid is None:
        raise HTTPException(status_code=401, detail="Your session has expired. Please log in again.")
    return uid
