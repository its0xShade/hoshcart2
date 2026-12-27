from __future__ import annotations

from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from email.utils import format_datetime

from app.core.cache import cache
from app.services import notifications, otp


async def test_notification_retry_and_backoff(session, monkeypatch):
    async def fail_telegram(chat_id, text):
        return False

    monkeypatch.setattr(notifications, "send_telegram_message", fail_telegram)

    notif = notifications.enqueue(session, "order_paid", {"order_id": "o1"}, telegram_id=12345)
    await session.commit()

    # First attempt fails -> stays pending with backoff scheduled
    sent = await notifications.process_pending(session)
    assert sent == 0
    await session.refresh(notif)
    assert notif.status == "pending"
    assert notif.attempts == 1
    assert notif.next_retry_at is not None
    assert notif.last_error == "telegram_delivery_failed"

    # Calling immediately skips it because next_retry_at is in the future
    assert await notifications.process_pending(session) == 0

    # Push attempts to MAX_RETRIES - 1 and expire retry window -> marks failed
    notif.attempts = notifications.MAX_RETRIES - 1
    notif.next_retry_at = datetime.now(UTC) - timedelta(seconds=1)
    await session.commit()

    await notifications.process_pending(session)
    await session.refresh(notif)
    assert notif.status == "failed"
    assert notif.attempts == notifications.MAX_RETRIES
    assert notif.next_retry_at is None


async def test_cache_distributed_lock():
    assert await cache.acquire_lock("worker:test-lock", ttl=30) is True
    assert await cache.acquire_lock("worker:test-lock", ttl=30) is False
    await cache.release_lock("worker:test-lock")
    assert await cache.acquire_lock("worker:test-lock", ttl=30) is True
    await cache.release_lock("worker:test-lock")


def test_smart_otp_email_extraction():
    now = datetime.now(UTC)

    # Unrelated email with 6-digit number should be ignored
    msg_noise = EmailMessage()
    msg_noise["From"] = "newsletter@shop.com"
    msg_noise["Subject"] = "Weekly Deals"
    msg_noise["Date"] = format_datetime(now)
    msg_noise.set_content("Your order number is 998877. Thanks for shopping!")
    assert otp.extract_otp_from_message(msg_noise, now=now) is None

    # Stale verification email should be ignored
    msg_old = EmailMessage()
    msg_old["From"] = "noreply@openai.com"
    msg_old["Subject"] = "Your ChatGPT verification code"
    msg_old["Date"] = format_datetime(now - timedelta(minutes=45))
    msg_old.set_content("Your verification code is: 112233")
    assert otp.extract_otp_from_message(msg_old, now=now) is None

    # Fresh verification email from expected sender succeeds
    msg_ok = EmailMessage()
    msg_ok["From"] = "noreply@openai.com"
    msg_ok["Subject"] = "Your ChatGPT verification code"
    msg_ok["Date"] = format_datetime(now - timedelta(minutes=2))
    msg_ok.set_content("Reference 445566. Your login code is: 654321.")
    assert otp.extract_otp_from_message(msg_ok, expected_sender="openai.com", now=now) == "654321"
    assert otp.extract_otp_from_message(msg_ok, expected_sender="anthropic.com", now=now) is None


async def test_healthz_deep(client):
    r = await client.get("/api/healthz/deep")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] in {"ok", "degraded"}
    assert "database" in data["checks"]
    assert "cache" in data["checks"]
    assert "rates" in data["checks"]
    assert "payments" in data["checks"]
