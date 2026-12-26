import hashlib
import hmac
import time

from app.core.config import get_settings


def _telegram_hash(data: dict, bot_token: str) -> str:
    check = "\n".join(f"{k}={data[k]}" for k in sorted(data))
    secret = hashlib.sha256(bot_token.encode()).digest()
    return hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()


async def test_register_login_me(client):
    r = await client.post("/api/auth/register", json={"email": "a@example.com", "password": "password123"})
    assert r.status_code == 201
    token = r.json()["access_token"]
    assert r.json()["user"]["referral_code"]

    r = await client.post("/api/auth/register", json={"email": "a@example.com", "password": "password123"})
    assert r.status_code == 409

    r = await client.post("/api/auth/login", json={"email": "a@example.com", "password": "wrongpass1"})
    assert r.status_code == 401

    r = await client.post("/api/auth/login", json={"email": "a@example.com", "password": "password123"})
    assert r.status_code == 200

    r = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == "a@example.com"


async def test_telegram_login(client):
    settings = get_settings()
    data = {"id": 777001, "first_name": "علی", "username": "ali", "auth_date": int(time.time())}
    data["hash"] = _telegram_hash(data, settings.telegram_bot_token)
    r = await client.post("/api/auth/telegram", json=data)
    assert r.status_code == 200, r.text
    assert r.json()["user"]["telegram_id"] == 777001

    bad = dict(data, hash="0" * 64)
    r = await client.post("/api/auth/telegram", json=bad)
    assert r.status_code == 401


async def test_telegram_bot_auth(client):
    r = await client.post(
        "/api/auth/telegram-bot",
        json={"telegram_id": 555, "username": "botuser"},
        headers={"X-Bot-Secret": "bot-internal-secret"},
    )
    assert r.status_code == 200
    r = await client.post("/api/auth/telegram-bot", json={"telegram_id": 555}, headers={"X-Bot-Secret": "wrong"})
    assert r.status_code == 401
