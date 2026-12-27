from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.models import Notification, Order, User
from app.services import notifications, orders
from app.services.email import send_email


def test_render_email_templates():
    subject, text, html = notifications.render_email(
        "renewal_reminder",
        {
            "product_name": "ChatGPT Plus",
            "plan_name": "یک ماهه",
            "expires_at": "2026-01-10",
            "renew_url": "http://localhost:3000/orders/abc",
        },
    )
    assert "ChatGPT Plus" in subject
    assert "تمدید" in text
    assert "http://localhost:3000/orders/abc" in text
    assert "ChatGPT Plus" in html
    assert "تمدید اشتراک" in html

    subject, text, html = notifications.render_email(
        "renewal_confirmed",
        {"order_id": "o1", "product_name": "Claude Pro", "plan_name": "سه ماهه", "expires_at": "2026-04-01"},
    )
    assert "تمدید شد" in subject
    assert "2026-04-01" in text
    assert "/orders/o1" in html

    subject, text, html = notifications.render_email(
        "order_paid", {"order_id": "o2", "product_name": "Cursor Pro", "plan_name": "یک ماهه"}
    )
    assert "پرداخت" in subject
    assert "Cursor Pro" in html

    subject, text, html = notifications.render_email("unknown_kind", {"text": "سلام"})
    assert "سلام" in text
    assert "هوش کارت" in html


async def test_process_pending_dual_channel(session_factory, monkeypatch):
    sent = {"telegram": [], "email": []}

    async def fake_tg(chat_id, text):
        sent["telegram"].append((chat_id, text))
        return True

    async def fake_email(to, subject, text, html=None):
        sent["email"].append((to, subject))
        return True

    monkeypatch.setattr(notifications, "send_telegram_message", fake_tg)
    monkeypatch.setattr(notifications, "send_email", fake_email)

    async with session_factory() as s:
        user = User(email="buyer@example.com", first_name="خریدار", telegram_id=12345, referral_code="ABC123")
        s.add(user)
        await s.flush()
        notifications.enqueue(
            s,
            "renewal_reminder",
            {
                "product_name": "ChatGPT Plus",
                "plan_name": "یک ماهه",
                "expires_at": "2026-01-10",
                "renew_url": "http://localhost:3000/orders/x",
            },
            user_id=user.id,
            email=user.email,
        )
        notifications.enqueue(
            s,
            "renewal_reminder",
            {"product_name": "Claude Pro", "plan_name": "یک ماهه", "expires_at": "2026-01-10"},
            user_id=user.id,
            email=user.email,
        )
        await s.commit()
        count = await notifications.process_pending(s)
        assert count == 2
        rows = (await s.execute(select(Notification))).scalars().all()
        assert all(n.status == "sent" for n in rows)

    assert len(sent["telegram"]) == 2
    assert len(sent["email"]) == 2
    assert sent["email"][0][0] == "buyer@example.com"


async def test_process_pending_email_only_and_failure(session_factory, monkeypatch):
    calls = {"email": 0}

    async def fake_tg(chat_id, text):
        return False

    async def fake_email(to, subject, text, html=None):
        calls["email"] += 1
        return True

    monkeypatch.setattr(notifications, "send_telegram_message", fake_tg)
    monkeypatch.setattr(notifications, "send_email", fake_email)

    async with session_factory() as s:
        user = User(email="mailonly@example.com", first_name="ایمیل", referral_code="MAIL01")
        s.add(user)
        await s.flush()
        notifications.enqueue(
            s,
            "renewal_reminder",
            {"product_name": "ChatGPT Plus", "plan_name": "یک ماهه", "expires_at": "2026-01-10"},
            user_id=user.id,
            email=user.email,
        )
        await s.commit()
        count = await notifications.process_pending(s)
        assert count == 1
        row = await s.scalar(select(Notification))
        assert row.status == "sent"
    assert calls["email"] == 1

    async def fake_email_fail(to, subject, text, html=None):
        return False

    monkeypatch.setattr(notifications, "send_email", fake_email_fail)
    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == "mailonly@example.com"))
        notifications.enqueue(s, "renewal_reminder", {"product_name": "ChatGPT Plus"}, user_id=user.id, email=user.email)
        await s.commit()
        count = await notifications.process_pending(s)
        assert count == 0
        row = await s.scalar(select(Notification).where(Notification.status == "pending", Notification.attempts == 1))
        assert row is not None
        assert row.next_retry_at is not None


async def test_renew_reminders_enqueues_email_and_renew_url(client, catalog, auth_headers, session_factory):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    async with session_factory() as s:
        order = await s.scalar(select(Order).where(Order.status == "delivered"))
        order.expires_at = datetime.now(UTC) + timedelta(days=2)
        await s.commit()
        count = await orders.renew_reminders(s)
        assert count == 1
        note = await s.scalar(select(Notification).where(Notification.kind == "renewal_reminder"))
        assert note.email == "buyer@example.com"
        assert note.payload["renew_url"].endswith(f"/orders/{order.id}")
        assert note.payload["product_name"] == "ChatGPT Plus"
        assert note.payload["days_left"] in (1, 2)
        assert await orders.renew_reminders(s) == 0


async def test_renewal_confirmed_notification(client, catalog, auth_headers, session_factory):
    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=auth_headers)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    async with session_factory() as s:
        order = await s.scalar(select(Order).where(Order.status == "delivered"))
        order_id = order.id

    r = await client.post(f"/api/orders/{order_id}/renew", json={"payment_method": "rial"}, headers=auth_headers)
    assert r.status_code in (200, 201), r.text
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    async with session_factory() as s:
        note = await s.scalar(select(Notification).where(Notification.kind == "renewal_confirmed"))
        assert note is not None
        assert note.email == "buyer@example.com"
        assert note.payload["expires_at"]
        assert note.payload["product_name"] == "ChatGPT Plus"


async def test_send_email_disabled_without_smtp():
    assert await send_email("a@b.com", "subject", "text") is False
