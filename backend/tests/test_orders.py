

async def test_catalog_lists_stock(client, catalog):
    r = await client.get("/api/products")
    assert r.status_code == 200
    products = r.json()
    assert len(products) == 1
    assert products[0]["stock"] == 3
    assert products[0]["plans"][0]["stock"] == 3

    r = await client.get("/api/products/chatgpt-plus")
    assert r.status_code == 200
    assert r.json()["min_price_irr"] == 690000


async def test_order_reserves_unique_items(client, catalog, auth_headers):
    r1 = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    assert r1.status_code == 201, r1.text
    r2 = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    assert r2.status_code == 201
    assert r1.json()["order"]["id"] != r2.json()["order"]["id"]
    assert r1.json()["payment"]["payment_url"]

    r = await client.get("/api/products")
    assert r.json()[0]["stock"] == 1

    r3 = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    assert r3.status_code == 201
    r4 = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    assert r4.status_code == 409


async def test_cancel_releases_item(client, catalog, auth_headers):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    order_id = r.json()["order"]["id"]
    r = await client.post(f"/api/orders/{order_id}/cancel", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["status"] == "cancelled"
    r = await client.get("/api/products")
    assert r.json()[0]["stock"] == 3


async def test_mock_payment_delivers_and_otp(client, catalog, auth_headers):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    order = r.json()["order"]
    payment = r.json()["payment"]
    assert order["status"] == "pending_payment"

    r = await client.get(f"/api/payments/mock/{payment['id']}/pay", follow_redirects=False)
    assert r.status_code == 302
    assert f"/orders/{order['id']}" in r.headers["location"]

    r = await client.get(f"/api/orders/{order['id']}", headers=auth_headers)
    assert r.json()["status"] == "delivered"
    assert r.json()["expires_at"] is not None

    r = await client.get(f"/api/orders/{order['id']}/credentials", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["email"].startswith("acc")
    assert r.json()["password"].startswith("pass")

    r = await client.get(f"/api/orders/{order['id']}/otp", headers=auth_headers)
    assert r.status_code == 200
    code = r.json()["code"]
    assert len(code) == 6 and code.isdigit()
    assert r.json()["seconds_remaining"] > 0

    # second payment attempt is idempotent
    r = await client.get(f"/api/payments/mock/{payment['id']}/pay", follow_redirects=False)
    assert r.status_code == 302


async def test_other_user_cannot_access_order(client, catalog, auth_headers):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    order_id = r.json()["order"]["id"]
    r = await client.post("/api/auth/register", json={"email": "other@example.com", "password": "password123"})
    other = {"Authorization": f"Bearer {r.json()['access_token']}"}
    r = await client.get(f"/api/orders/{order_id}", headers=other)
    assert r.status_code == 404
    r = await client.get(f"/api/orders/{order_id}/credentials", headers=other)
    assert r.status_code == 400


def test_crypto_payment_amount_formats_cents_as_decimal(monkeypatch):
    from app.core.config import get_settings
    from app.models import Order, Payment
    from app.services import payments as payments_service

    monkeypatch.setenv("CRYPTO_USDT_TRC20_ADDRESS", "TTestAddress123456789")
    get_settings.cache_clear()
    try:
        payment = Payment(id="pay-123456789012", gateway="crypto", amount=2050, currency="USDT")
        order = Order(id="order-1", user_id="user-1", plan_id="plan-1")
        init = payments_service._create_crypto(payment, order)
        assert init.payload["amount"] == "20.50"
    finally:
        get_settings.cache_clear()


async def test_renew_reminders_handles_naive_sqlite_datetime(session, catalog, auth_headers, client):
    from datetime import UTC, datetime, timedelta

    from app.models import Order
    from app.services import orders as orders_service

    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    order_id = r.json()["order"]["id"]
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    order = await session.get(Order, order_id)
    assert order is not None
    # Simulate naive UTC datetime as returned by SQLite
    order.expires_at = datetime.now(UTC).replace(tzinfo=None) + timedelta(days=1)
    order.renewal_reminder_sent_at = None
    await session.commit()

    queued = await orders_service.renew_reminders(session)
    assert queued == 1
