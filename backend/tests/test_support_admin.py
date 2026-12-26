from sqlalchemy import select

from app.models import User


async def _make_admin(session_factory, email: str) -> None:
    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == email))
        user.is_admin = True
        await s.commit()


async def test_support_fallback_otp_and_kb(client, catalog, auth_headers):
    r = await client.post("/api/support/chat", json={"message": "سلام، DNS را چطور تنظیم کنم؟"}, headers=auth_headers)
    assert r.status_code == 200, r.text
    assert "DNS" in r.json()["reply"] or "dns" in r.json()["reply"].lower()

    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    r = await client.post("/api/support/chat", json={"message": "کد ورود می‌خوام"}, headers=auth_headers)
    assert r.status_code == 200
    assert "get_order_otp" in r.json()["tool_calls"]
    assert any(ch.isdigit() for ch in r.json()["reply"])

    r = await client.post("/api/support/chat", json={"message": "اکانتم خراب شده، تعویض می‌خوام"}, headers=auth_headers)
    assert r.status_code == 200
    assert "request_replacement" in r.json()["tool_calls"]


async def test_admin_flow(client, catalog, auth_headers, session_factory):
    await _make_admin(session_factory, "buyer@example.com")
    r = await client.get("/api/admin/stats", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["stock_available"] == 3

    r = await client.post(
        "/api/admin/inventory",
        json={"plan_id": catalog["plan_id"], "items": [{"email": "new@example.com", "password": "pw"}]},
        headers=auth_headers,
    )
    assert r.status_code == 201
    assert r.json()["added"] == 1

    r = await client.get("/api/admin/inventory", headers=auth_headers)
    assert len(r.json()) == 4
    assert "encrypted_payload" not in r.json()[0]

    # replacement flow
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    order_id = r.json()["order"]["id"]
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)
    r = await client.post("/api/support/chat", json={"message": "اکانتم خراب شده، تعویض می‌خوام"}, headers=auth_headers)
    assert "request_replacement" in r.json()["tool_calls"]

    r = await client.get("/api/admin/replacements", headers=auth_headers)
    assert len(r.json()) == 1
    request_id = r.json()[0]["id"]
    r = await client.post(f"/api/admin/replacements/{request_id}/approve", headers=auth_headers)
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "approved"

    r = await client.get(f"/api/orders/{order_id}/credentials", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["email"] != ""


async def test_non_admin_forbidden(client, catalog, auth_headers):
    r = await client.get("/api/admin/stats", headers=auth_headers)
    assert r.status_code == 403
