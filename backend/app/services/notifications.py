from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta
from html import escape
from typing import Any

import httpx
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Notification, User
from app.services.email import send_email

logger = logging.getLogger(__name__)

EMAIL_KINDS = {
    "order_paid",
    "renewal_reminder",
    "renewal_confirmed",
    "replacement_requested",
    "support_reply",
    "password_reset",
    "email_verify",
    "back_in_stock",
}


def enqueue(
    session: AsyncSession,
    kind: str,
    payload: dict[str, Any] | None = None,
    *,
    user_id: str | None = None,
    telegram_id: int | None = None,
    email: str | None = None,
) -> Notification:
    notification = Notification(
        kind=kind,
        payload=payload or {},
        user_id=user_id,
        telegram_id=telegram_id,
        email=email,
        status="pending",
    )
    session.add(notification)
    return notification


def _order_url(payload: dict[str, Any]) -> str:
    settings = get_settings()
    order_id = payload.get("order_id")
    if order_id:
        return f"{settings.frontend_url}/orders/{order_id}"
    return f"{settings.frontend_url}/dashboard/orders"


def render_text(kind: str, payload: dict[str, Any]) -> str:
    if kind == "order_paid":
        return (
            "✅ پرداخت شما تأیید شد\n"
            f"سفارش: {payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            "اکانت شما آماده است؛ از داشبورد یا بخش «سفارش‌های من» آن را ببینید.\n"
            f"{_order_url(payload)}"
        )
    if kind == "renewal_reminder":
        return (
            "⏳ اشتراک شما به‌زودی تمام می‌شود\n"
            f"{payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"تاریخ انقضا: {payload.get('expires_at', '')}\n"
            f"برای تمدید سریع: {payload.get('renew_url') or _order_url(payload)}"
        )
    if kind == "renewal_confirmed":
        return (
            "✅ اشتراک شما تمدید شد\n"
            f"{payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"تاریخ انقضای جدید: {payload.get('expires_at', '')}\n"
            f"مشاهده سفارش: {_order_url(payload)}"
        )
    if kind == "replacement_requested":
        return (
            "🔁 درخواست تعویض ثبت شد\n"
            f"سفارش: {payload.get('order_id', '')}\n"
            f"دلیل: {payload.get('reason', '')}"
        )
    if kind == "support_reply":
        return (
            "💬 پاسخ پشتیبانی هوش کارت\n"
            f"موضوع: {payload.get('subject', '')}\n"
            f"{payload.get('message', '')}"
        )
    if kind == "escalation":
        return f"🆘 ارجاع به ادمین\nکاربر: {payload.get('user', '')}\nپیام: {payload.get('message', '')}"
    if kind == "admin_new_order":
        return (
            "🧾 سفارش جدید\n"
            f"محصول: {payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"مبلغ: {payload.get('amount_irr', 0):,} ریال"
        )
    if kind == "live_order_feed":
        kind_label = "تمدید اشتراک" if payload.get("is_renewal") else "خرید جدید"
        return (
            "⚡ سفارش جدید تحویل آنی شد!\n"
            f"محصول: {payload.get('product_name', '')} — {payload.get('plan_name', '')}\n"
            f"نوع: {kind_label}\n"
            "وضعیت: تحویل خودکار ✅"
        )
    return payload.get("text", "اعلان جدید")


def _email_layout(
    title: str,
    intro: str,
    rows: list[tuple[str, str]],
    cta_label: str | None,
    cta_url: str | None,
    footer: str,
) -> str:
    rows_html = "".join(
        f'<tr><td style="padding:10px 0;color:#44546b;font-size:13px;">{escape(label)}</td>'
        f'<td style="padding:10px 0;color:#0b1526;font-size:13px;font-weight:600;text-align:left;">{escape(value)}</td></tr>'
        for label, value in rows
    )
    cta_html = (
        f'<a href="{escape(cta_url, quote=True)}" style="display:inline-block;margin-top:20px;padding:12px 24px;'
        "border-radius:12px;background:#0284c7;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;\">"
        f"{escape(cta_label)}</a>"
        if cta_label and cta_url
        else ""
    )
    return (
        '<!doctype html><html lang="fa" dir="rtl"><body style="margin:0;padding:24px;background:#f3f6fb;'
        "font-family:Tahoma,'Vazirmatn',Arial,sans-serif;\">"
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        'style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;border:1px solid #e3e9f2;">'
        '<tr><td style="padding:24px 28px 8px;border-bottom:1px solid #eef2f8;">'
        '<p style="margin:0;font-size:16px;font-weight:700;color:#0b1526;">هوش کارت</p>'
        '<p style="margin:4px 0 0;font-size:11px;color:#7b8aa1;">فروشگاه اکانت هوش مصنوعی</p></td></tr>'
        f'<tr><td style="padding:24px 28px;"><h1 style="margin:0 0 8px;font-size:18px;color:#0b1526;">{escape(title)}</h1>'
        f'<p style="margin:0 0 16px;font-size:13px;line-height:1.9;color:#44546b;">{escape(intro)}</p>'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0">{rows_html}</table>{cta_html}</td></tr>'
        '<tr><td style="padding:16px 28px 24px;border-top:1px solid #eef2f8;">'
        f'<p style="margin:0;font-size:11px;line-height:1.8;color:#7b8aa1;">{escape(footer)}</p></td></tr>'
        "</table></body></html>"
    )


def render_email(kind: str, payload: dict[str, Any]) -> tuple[str, str, str]:
    product = str(payload.get("product_name", "") or "اکانت هوش مصنوعی")
    plan = str(payload.get("plan_name", "") or "")
    expires = str(payload.get("expires_at", "") or "")
    footer = "این ایمیل به‌صورت خودکار از طرف هوش کارت ارسال شده است."

    if kind == "renewal_reminder":
        renew_url = str(payload.get("renew_url") or _order_url(payload))
        subject = f"اشتراک {product} شما به‌زودی تمام می‌شود"
        text = (
            f"سلام!\n\nاشتراک {product} ({plan}) شما در تاریخ {expires} به پایان می‌رسد.\n"
            f"برای تمدید بدون قطعی سرویس از لینک زیر استفاده کنید:\n{renew_url}\n\nهوش کارت"
        )
        html = _email_layout(
            title="اشتراک شما به‌زودی تمام می‌شود",
            intro=f"اشتراک {product} ({plan}) شما به‌زودی به پایان می‌رسد. برای جلوگیری از قطع سرویس، همین حالا آن را تمدید کنید.",
            rows=[("محصول", product), ("پلن", plan), ("تاریخ انقضا", expires)],
            cta_label="تمدید اشتراک",
            cta_url=renew_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "renewal_confirmed":
        order_url = _order_url(payload)
        subject = f"اشتراک {product} شما تمدید شد"
        text = (
            f"سلام!\n\nاشتراک {product} ({plan}) شما با موفقیت تمدید شد.\n"
            f"تاریخ انقضای جدید: {expires}\nمشاهده سفارش: {order_url}\n\nهوش کارت"
        )
        html = _email_layout(
            title="اشتراک شما با موفقیت تمدید شد",
            intro=f"پرداخت تمدید شما تأیید شد و اشتراک {product} ({plan}) تمدید شد.",
            rows=[("محصول", product), ("پلن", plan), ("تاریخ انقضای جدید", expires)],
            cta_label="مشاهده سفارش",
            cta_url=order_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "order_paid":
        order_url = _order_url(payload)
        subject = f"پرداخت شما تأیید شد — {product}"
        text = (
            f"سلام!\n\nپرداخت سفارش {product} ({plan}) شما تأیید شد و اکانت آماده استفاده است.\n"
            f"مشاهده اکانت: {order_url}\n\nهوش کارت"
        )
        html = _email_layout(
            title="پرداخت شما تأیید شد",
            intro=f"اکانت {product} ({plan}) شما آماده است. از داشبورد می‌توانید اطلاعات ورود و کد ورود را ببینید.",
            rows=[("محصول", product), ("پلن", plan)],
            cta_label="مشاهده اکانت",
            cta_url=order_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "replacement_requested":
        order_url = _order_url(payload)
        subject = "درخواست تعویض شما ثبت شد"
        text = (
            f"سلام!\n\nدرخواست تعویض شما برای سفارش {payload.get('order_id', '')} ثبت شد.\n"
            f"دلیل: {payload.get('reason', '')}\nتیم پشتیبانی در اسرع وقت بررسی می‌کند.\n\nهوش کارت"
        )
        html = _email_layout(
            title="درخواست تعویض ثبت شد",
            intro="درخواست تعویض شما دریافت شد و تیم پشتیبانی در اسرع وقت آن را بررسی می‌کند.",
            rows=[("سفارش", str(payload.get("order_id", ""))), ("دلیل", str(payload.get("reason", "")))],
            cta_label="مشاهده سفارش",
            cta_url=order_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "support_reply":
        subject = f"پاسخ پشتیبانی: {payload.get('subject', '')}"
        text = (
            f"سلام!\n\nتیم پشتیبانی هوش کارت به گفتگوی «{payload.get('subject', '')}» پاسخ داد:\n"
            f"{payload.get('message', '')}\n\nبرای مشاهده ادامه گفتگو وارد داشبورد شوید.\n\nهوش کارت"
        )
        html = _email_layout(
            title="پاسخ پشتیبانی هوش کارت",
            intro=f"تیم پشتیبانی به گفتگوی «{payload.get('subject', '')}» پاسخ داد:",
            rows=[("پیام", str(payload.get("message", "")))],
            cta_label="ورود به داشبورد",
            cta_url=f"{get_settings().frontend_url}/dashboard/support",
            footer=footer,
        )
        return subject, text, html

    if kind == "password_reset":
        reset_url = str(payload.get("reset_url", ""))
        subject = "بازیابی رمز عبور هوش کارت"
        text = (
            "سلام!\n\nبرای تنظیم رمز عبور جدید در هوش کارت روی لینک زیر کلیک کنید:\n"
            f"{reset_url}\n\nاگر این درخواست از طرف شما نبوده، این ایمیل را نادیده بگیرید.\n\nهوش کارت"
        )
        html = _email_layout(
            title="بازیابی رمز عبور",
            intro="درخواست تغییر رمز عبور برای حساب شما ثبت شد. برای تنظیم رمز جدید از دکمه زیر استفاده کنید.",
            rows=[("اعتبار لینک", f"{payload.get('ttl_minutes', 30)} دقیقه")],
            cta_label="تنظیم رمز عبور جدید",
            cta_url=reset_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "email_verify":
        verify_url = str(payload.get("verify_url", ""))
        subject = "تأیید ایمیل حساب هوش کارت"
        text = (
            "سلام!\n\nبرای تأیید ایمیل خود در هوش کارت روی لینک زیر کلیک کنید:\n"
            f"{verify_url}\n\nهوش کارت"
        )
        html = _email_layout(
            title="تأیید ایمیل",
            intro="برای افزایش امنیت حساب کاربری و دریافت اعلان‌های مهم، ایمیل خود را تأیید کنید.",
            rows=[("اعتبار لینک", f"{payload.get('ttl_hours', 24)} ساعت")],
            cta_label="تأیید ایمیل",
            cta_url=verify_url,
            footer=footer,
        )
        return subject, text, html

    if kind == "back_in_stock":
        product_url = f"{get_settings().frontend_url.rstrip('/')}/products/{payload.get('slug', '')}"
        subject = f"{product} دوباره موجود شد!"
        text = f"سلام!\n\nاکانت {product} هم‌اکنون موجود و آماده تحویل آنی است:\n{product_url}\n\nهوش کارت"
        html = _email_layout(
            title="موجودی شارژ شد!",
            intro=f"اکانت {product} که منتظرش بودید دوباره موجود شده و آماده تحویل آنی است.",
            rows=[("محصول", product)],
            cta_label="مشاهده و خرید",
            cta_url=product_url,
            footer=footer,
        )
        return subject, text, html

    text = render_text(kind, payload)
    return "اعلان هوش کارت", text, _email_layout("اعلان هوش کارت", text, [], None, None, footer)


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


MAX_RETRIES = 5


async def process_pending(session: AsyncSession, limit: int = 50) -> int:
    now = datetime.now(UTC)
    result = await session.execute(
        select(Notification)
        .where(
            Notification.status == "pending",
            or_(Notification.next_retry_at.is_(None), Notification.next_retry_at <= now),
        )
        .order_by(Notification.created_at)
        .limit(limit)
        .with_for_update(skip_locked=True)
    )
    notifications = list(result.scalars().all())
    sent = 0
    for notification in notifications:
        user = await session.get(User, notification.user_id) if notification.user_id else None
        chat_id = (
            notification.telegram_id
            if notification.telegram_id is not None
            else (
                notification.payload.get("chat_id")
                if notification.kind == "live_order_feed"
                else (user.telegram_id if user else None)
            )
        )
        email = notification.email or (user.email if user else None)
        text = render_text(notification.kind, notification.payload)
        delivered = False
        error_reason: str | None = None
        if chat_id is not None and await send_telegram_message(chat_id, text):
            delivered = True
        elif chat_id is not None:
            error_reason = "telegram_delivery_failed"
        if email and notification.kind in EMAIL_KINDS:
            subject, body_text, html = render_email(notification.kind, notification.payload)
            if await send_email(email, subject, body_text, html):
                delivered = True
            elif not error_reason:
                error_reason = "email_delivery_failed"
        if delivered:
            notification.status = "sent"
            notification.sent_at = now
            notification.next_retry_at = None
            notification.last_error = None
            sent += 1
        else:
            notification.attempts = (notification.attempts or 0) + 1
            notification.last_error = (error_reason or "no_delivery_channel")[:400]
            if notification.attempts >= MAX_RETRIES:
                notification.status = "failed"
                notification.next_retry_at = None
            else:
                backoff_minutes = 2 ** notification.attempts
                notification.next_retry_at = now + timedelta(minutes=backoff_minutes)
    await session.commit()
    return sent
