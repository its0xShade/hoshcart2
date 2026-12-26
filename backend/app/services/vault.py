from __future__ import annotations

from typing import Any

from app.core.config import get_settings
from app.core.crypto import decrypt_json, encrypt_json


def encrypt_item(payload: dict[str, Any]) -> str:
    return encrypt_json(payload, get_settings().vault_key_bytes)


def decrypt_item(token: str) -> dict[str, Any]:
    return decrypt_json(token, get_settings().vault_key_bytes)
