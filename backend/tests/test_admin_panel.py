from sqlalchemy import select

from app.models import Notification, User
from app.services import rates


async def _make_admin(session_factory, email: str) -> None:
    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == email))
        user.is_admin = True
        await s.commit()


async def test_admin_tickets_flow(client, catalog, auth_headers, session_factory):
    r = await client.post("/api/support/chat", json={"message": "سلام، DNS را چطور تنظیم کنم؟"}, headers=auth_headers)
    assert r.status_code == 200, r.text
    ticket_id = r.json()["ticket_id"]

    r = await client.get("/api/admin/tickets", headers=auth_headers)
    assert r.status_code == 403

    await _make_admin(session_factory, "buyer@example.com")

    r = await client.get("/api/admin/tickets", headers=auth_headers)
    assert r.status_code == 200, r.text
    tickets = r.json()
    assert len(tickets) == 1
    assert tickets[0]["id"] == ticket_id
    assert tickets[0]["user_email"] == "buyer@example.com"
    assert tickets[0]["message_count"] >= 2

    r = await client.get(f"/api/admin/tickets/{ticket_id}", headers=auth_headers)
    assert r.status_code == 200
    detail = r.json()
    assert detail["ticket"]["id"] == ticket_id
    assert len(detail["messages"]) >= 2

    r = await client.post(
        f"/api/admin/tickets/{ticket_id}/reply",
        json={"message": "سلام، DNS را روی 1.1.1.1 تنظیم کنید."},
        headers=auth_headers,
    )
    assert r.status_code == 200, r.text
    detail = r.json()
    assert detail["ticket"]["status"] == "answered"
    assert detail["messages"][-1]["role"] == "admin"
    assert "1.1.1.1" in detail["messages"][-1]["content"]

    async with session_factory() as s:
        note = await s.scalar(select(Notification).where(Notification.kind == "support_reply"))
        assert note is not None
        assert note.email == "buyer@example.com"
        assert note.payload["ticket_id"] == ticket_id

    r = await client.post(f"/api/admin/tickets/{ticket_id}/close", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["status"] == "closed"

    r = await client.get("/api/admin/tickets/unknown", headers=auth_headers)
    assert r.status_code == 404


async def test_admin_notifications_audit_and_status(client, catalog, auth_headers, session_factory, monkeypatch):
    await _make_admin(session_factory, "buyer@example.com")

    r = await client.post(
        "/api/admin/inventory",
        json={"plan_id": catalog["plan_id"], "items": [{"email": "audit@example.com", "password": "pw"}]},
        headers=auth_headers,
    )
    assert r.status_code == 201, r.text

    r = await client.get("/api/admin/audit-logs", headers=auth_headers)
    assert r.status_code == 200
    logs = r.json()
    assert any(entry["action"] == "inventory_add" for entry in logs)

    r = await client.post(
        "/api/admin/posts",
        json={"title": "مقاله تستی پنل", "excerpt": "خلاصه", "content_md": "متن", "status": "draft"},
        headers=auth_headers,
    )
    assert r.status_code == 201, r.text
    r = await client.get("/api/admin/audit-logs", headers=auth_headers)
    assert any(entry["action"] == "post_create" for entry in r.json())

    async with session_factory() as s:
        from app.services import notifications

        notifications.enqueue(s, "renewal_reminder", {"product_name": "ChatGPT Plus"}, email="x@example.com")
        await s.commit()
        note = await s.scalar(select(Notification))
        note_id = note.id

    r = await client.get("/api/admin/notifications", headers=auth_headers)
    assert r.status_code == 200
    assert any(item["id"] == note_id for item in r.json())

    r = await client.post(f"/api/admin/notifications/{note_id}/retry", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["status"] == "pending"

    async def no_live(url: str) -> int | None:
        return None

    rates.reset_cache()
    monkeypatch.setattr(rates, "fetch_live_rate", no_live)
    r = await client.get("/api/admin/status", headers=auth_headers)
    assert r.status_code == 200, r.text
    status = r.json()
    assert status["rate"]["usd_toman"] == 95000
    assert status["rate"]["source"] == "manual"
    assert status["counts"]["products"] == 1
    assert status["counts"]["posts"] == 1
    assert status["counts"]["users"] >= 1
    assert "email_enabled" in status
    assert "telegram_enabled" in status


async def test_admin_users_stats(client, catalog, auth_headers, session_factory):
    await _make_admin(session_factory, "buyer@example.com")
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    r = await client.get("/api/admin/users", headers=auth_headers)
    assert r.status_code == 200
    users = r.json()
    buyer = next(u for u in users if u["email"] == "buyer@example.com")
    assert buyer["orders_count"] == 1
    assert buyer["total_spent_irr"] == 690000
