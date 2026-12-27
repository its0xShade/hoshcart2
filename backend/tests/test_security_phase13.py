from __future__ import annotations

import pytest

from app.core.cache import cache
from app.core.config import get_settings
from app.models import Payment, User
from app.services import wallet


async def test_get_payment_requires_auth_and_owner(client, catalog, auth_headers):
    r = await client.post(
        "/api/orders",
        json={"plan_id": catalog["plan_id"], "payment_method": "rial"},
        headers=auth_headers,
    )
    payment_id = r.json()["payment"]["id"]

    # Unauthenticated rejected
    r_anon = await client.get(f"/api/payments/{payment_id}")
    assert r_anon.status_code == 401

    # Owner allowed
    r_owner = await client.get(f"/api/payments/{payment_id}", headers=auth_headers)
    assert r_owner.status_code == 200
    assert r_owner.json()["id"] == payment_id

    # Another user rejected with 404
    r_reg = await client.post(
        "/api/auth/register", json={"email": "intruder@example.com", "password": "password123"}
    )
    other_headers = {"Authorization": f"Bearer {r_reg.json()['access_token']}"}
    r_other = await client.get(f"/api/payments/{payment_id}", headers=other_headers)
    assert r_other.status_code == 404


async def test_crypto_webhook_validates_secret_amount_currency_and_replay(
    client, session, catalog, auth_headers, monkeypatch
):
    monkeypatch.setenv("CRYPTO_WEBHOOK_SECRET", "super-secret-hook")
    get_settings.cache_clear()
    try:
        r1 = await client.post(
            "/api/orders",
            json={"plan_id": catalog["plan_id"], "payment_method": "crypto"},
            headers=auth_headers,
        )
        p1_id = r1.json()["payment"]["id"]
        r2 = await client.post(
            "/api/orders",
            json={"plan_id": catalog["plan_id"], "payment_method": "crypto"},
            headers=auth_headers,
        )
        p2_id = r2.json()["payment"]["id"]

        p1 = await session.get(Payment, p1_id)
        assert p1 is not None

        # Wrong secret -> 401
        r_bad_secret = await client.post(
            "/api/payments/webhook/crypto",
            json={"payment_id": p1_id, "tx_hash": "0xabc1"},
            headers={"X-Crypto-Secret": "wrong"},
        )
        assert r_bad_secret.status_code == 401

        # Wrong currency -> 400
        r_bad_currency = await client.post(
            "/api/payments/webhook/crypto",
            json={"payment_id": p1_id, "tx_hash": "0xabc1", "currency": "BTC"},
            headers={"X-Crypto-Secret": "super-secret-hook"},
        )
        assert r_bad_currency.status_code == 400

        # Underpayment -> 400
        r_under = await client.post(
            "/api/payments/webhook/crypto",
            json={"payment_id": p1_id, "tx_hash": "0xabc1", "amount": "0.01", "currency": "USDT"},
            headers={"X-Crypto-Secret": "super-secret-hook"},
        )
        assert r_under.status_code == 400

        # Valid payment succeeds
        expected = f"{p1.amount / 100:.2f}"
        r_ok = await client.post(
            "/api/payments/webhook/crypto",
            json={"payment_id": p1_id, "tx_hash": "0xabc1", "amount": expected, "currency": "USDT"},
            headers={"X-Crypto-Secret": "super-secret-hook"},
        )
        assert r_ok.status_code == 200

        # Replay of same tx_hash on second payment -> 409
        r_replay = await client.post(
            "/api/payments/webhook/crypto",
            json={"payment_id": p2_id, "tx_hash": "0xabc1", "amount": expected, "currency": "USDT"},
            headers={"X-Crypto-Secret": "super-secret-hook"},
        )
        assert r_replay.status_code == 409
    finally:
        get_settings.cache_clear()


async def test_wallet_debit_atomic_prevents_overdraft(session):
    user = User(email="wallet-test@example.com", referral_code="WLT12345", wallet_balance=1000)
    session.add(user)
    await session.commit()

    await wallet.debit(session, user, 700, kind="purchase", description="first")
    assert user.wallet_balance == 300

    with pytest.raises(wallet.InsufficientBalance):
        await wallet.debit(session, user, 400, kind="purchase", description="overdraft")
    await session.refresh(user)
    assert user.wallet_balance == 300


async def test_login_rate_limiting(client):
    cache._memory.clear()
    try:
        for _ in range(10):
            r = await client.post(
                "/api/auth/login", json={"email": "victim@example.com", "password": "wrong"}
            )
            assert r.status_code == 401
        r_limited = await client.post(
            "/api/auth/login", json={"email": "victim@example.com", "password": "wrong"}
        )
        assert r_limited.status_code == 429
    finally:
        cache._memory.clear()
