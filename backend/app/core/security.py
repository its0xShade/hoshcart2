from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import time
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import parse_qsl

import httpx
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from app.core.config import get_settings

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False
    except Exception:  # noqa: BLE001
        return False


def create_access_token(user_id: str, *, is_admin: bool = False) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": user_id,
        "adm": is_admin,
        "jti": uuid.uuid4().hex,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_ttl_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_opaque_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)


async def verify_google_id_token(id_token: str, client_id: str) -> dict[str, Any] | None:
    if not id_token or not client_id:
        return None
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
            )
            if response.status_code != 200:
                return None
            data = response.json()
    except Exception:  # noqa: BLE001
        return None
    if data.get("aud") != client_id:
        return None
    if str(data.get("email_verified", "")).lower() != "true":
        return None
    if not data.get("sub") or not data.get("email"):
        return None
    return {
        "sub": str(data["sub"]),
        "email": str(data["email"]).lower().strip(),
        "name": data.get("name") or data.get("given_name"),
    }


def decode_access_token(token: str) -> dict[str, Any] | None:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def verify_telegram_login(data: dict[str, Any], bot_token: str, max_age_seconds: int = 86400) -> bool:
    """Validate Telegram Login Widget payload (https://core.telegram.org/widgets/login#checking-authorization)."""
    if not bot_token:
        return False
    received_hash = data.get("hash")
    if not received_hash:
        return False
    check_pairs = sorted((k, str(v)) for k, v in data.items() if k != "hash" and v is not None)
    check_string = "\n".join(f"{k}={v}" for k, v in check_pairs)
    secret_key = hashlib.sha256(bot_token.encode()).digest()
    computed = hmac.new(secret_key, check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(computed, str(received_hash)):
        return False
    auth_date = data.get("auth_date")
    if auth_date is not None:
        try:
            if time.time() - int(auth_date) > max_age_seconds:
                return False
        except (TypeError, ValueError):
            return False
    return True


def verify_telegram_init_data(init_data: str, bot_token: str, max_age_seconds: int = 86400) -> dict[str, Any] | None:
    """Validate Telegram Mini App initData and return its parsed fields."""
    if not bot_token or not init_data:
        return None
    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", None)
    if not received_hash:
        return None
    check_string = "\n".join(f"{k}={pairs[k]}" for k in sorted(pairs))
    secret_key = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    computed = hmac.new(secret_key, check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(computed, received_hash):
        return None
    try:
        auth_date = int(pairs.get("auth_date", "0"))
        if time.time() - auth_date > max_age_seconds:
            return None
        user = json.loads(pairs.get("user", "{}"))
    except (ValueError, json.JSONDecodeError):
        return None
    return {"user": user, "auth_date": auth_date}
