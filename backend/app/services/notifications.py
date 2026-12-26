from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Notification, User

logger = logging.getLogger(__name__)


def enqueue(
    session: AsyncSession,
    kind: str,
    payload: dict[str, Any] | None = None,
    *,
    user_id: str | None = None,
    telegram_id: int | None = None,
) -> Notification:
    notification = Notification(
        kind=kind, payload=payload or {}, user_id=user_id, telegram_id=telegram_id, status="pending"
    )
    session.add(notification)
    return notification


def render_text(kind: str, payload: dict[str, Any]) -> str:
    if kind == "order_paid":
        return (
            "✅ پرداخت شما تأیید شد\n"
            f"سفارش: {payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            "اکانت شما آماده است؛ از داشبورد یا بخش «سفارش‌های من» آن را ببینید."
        )
    if kind == "renewal_reminder":
        return (
            "⏳ اشتراک شما به‌زودی تمام می‌شود\n"
            f"{payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"تاریخ انقضا: {payload.get('expires_at', '')}\n"
            "برای تمدید سریع با یک کلیک وارد ربات شوید."
        )
    if kind == "replacement_requested":
        return (
            "🔁 درخواست تعویض ثبت شد\n"
            f"سفارش: {payload.get('order_id', '')}\n"
            f"دلیل: {payload.get('reason', '')}"
        )
    if kind == "escalation":
        return f"🆘 ارجاع به ادمین\nکاربر: {payload.get('user', '')}\nپیام: {payload.get('message', '')}"
    if kind == "admin_new_order":
        return (
            "🧾 سفارش جدید\n"
            f"محصول: {payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"مبلغ: {payload.get('amount_irr', 0):,} ریال"
        )
    return payload.get("text", "اعلان جدید")


async def send_telegram_message(chat_id: int | str, text: str) -> bool:
    settings = get_settings()
    if not settings.telegram_bot_token:
        return False
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(url, json={"chat_id": chat_id, "text": text})
            return response.status_code == 200 and response.json().get("ok", False)
    except Exception:  # noqa: BLE001
        logger.exception("Telegram send failed")
        return False


async def process_pending(session: AsyncSession, limit: int = 50) -> int:
    result = await session.execute(
        select(Notification).where(Notification.status == "pending").order_by(Notification.created_at).limit(limit)
    )
    notifications = list(result.scalars().all())
    sent = 0
    for notification in notifications:
        chat_id = notification.telegram_id
        if chat_id is None and notification.user_id:
            user = await session.get(User, notification.user_id)
            chat_id = user.telegram_id if user else None
        text = render_text(notification.kind, notification.payload)
        ok = await send_telegram_message(chat_id, text) if chat_id is not None else False
        notification.status = "sent" if ok else "failed"
        notification.sent_at = datetime.now(UTC)
        if ok:
            sent += 1
    await session.commit()
    return sent
