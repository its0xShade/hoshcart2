from sqlalchemy import select

from app.models import User


async def test_wallet_insufficient_fails(client, catalog, auth_headers):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "wallet"}, headers=auth_headers)
    assert r.status_code == 400
    r = await client.get("/api/products")
    assert r.json()[0]["stock"] == 3


async def test_wallet_topup_and_purchase(client, catalog, auth_headers):
    r = await client.post("/api/wallet/topup", json={"amount_irr": 700000, "gateway": "rial"}, headers=auth_headers)
    assert r.status_code == 201, r.text
    payment = r.json()
    r = await client.get(f"/api/payments/mock/{payment['id']}/pay", follow_redirects=False)
    assert r.status_code == 302
    r = await client.get("/api/wallet", headers=auth_headers)
    assert r.json()["balance"] == 700000
    assert r.json()["transactions"][0]["kind"] == "topup"

    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "wallet"}, headers=auth_headers)
    assert r.status_code == 201
    assert r.json()["order"]["status"] == "delivered"
    r = await client.get("/api/wallet", headers=auth_headers)
    assert r.json()["balance"] == 10000


async def test_referral_reward(client, catalog, session_factory):
    r = await client.post("/api/auth/register", json={"email": "referrer@example.com", "password": "password123"})
    referrer = r.json()["user"]
    code = referrer["referral_code"]

    r = await client.post(
        "/api/auth/register",
        json={"email": "invited@example.com", "password": "password123", "referral_code": code},
    )
    invited_token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {invited_token}"}

    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=headers)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == "referrer@example.com"))
        assert user.wallet_balance == 50000

    r = await client.get("/api/referral", headers=headers)
    assert r.status_code == 200
    assert r.json()["invited_count"] == 0
