from __future__ import annotations

import base64
import json
import os
from typing import Any

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

NONCE_SIZE = 12


class VaultError(Exception):
    pass


def encrypt_json(payload: dict[str, Any], key: bytes) -> str:
    if len(key) != 32:
        raise VaultError("Vault key must be 32 bytes")
    nonce = os.urandom(NONCE_SIZE)
    plaintext = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ciphertext = AESGCM(key).encrypt(nonce, plaintext, None)
    return base64.b64encode(nonce + ciphertext).decode("ascii")


def decrypt_json(token: str, key: bytes) -> dict[str, Any]:
    if len(key) != 32:
        raise VaultError("Vault key must be 32 bytes")
    try:
        raw = base64.b64decode(token)
        nonce, ciphertext = raw[:NONCE_SIZE], raw[NONCE_SIZE:]
        plaintext = AESGCM(key).decrypt(nonce, ciphertext, None)
        return json.loads(plaintext.decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        raise VaultError("Unable to decrypt vault payload") from exc
