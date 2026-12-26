import base64

import pytest

from app.core.crypto import VaultError, decrypt_json, encrypt_json

KEY = b"a" * 32


def test_roundtrip():
    payload = {"email": "a@b.c", "password": "p@ss", "totp_secret": "JBSWY3DPEHPK3PXP"}
    token = encrypt_json(payload, KEY)
    assert "a@b.c" not in token
    assert decrypt_json(token, KEY) == payload


def test_random_nonce():
    payload = {"email": "a@b.c"}
    assert encrypt_json(payload, KEY) != encrypt_json(payload, KEY)


def test_tamper_detection():
    token = encrypt_json({"email": "a@b.c"}, KEY)
    raw = bytearray(base64.b64decode(token))
    raw[-1] ^= 0xFF
    with pytest.raises(VaultError):
        decrypt_json(base64.b64encode(bytes(raw)).decode(), KEY)


def test_wrong_key():
    token = encrypt_json({"email": "a@b.c"}, KEY)
    with pytest.raises(VaultError):
        decrypt_json(token, b"b" * 32)
