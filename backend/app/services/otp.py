from __future__ import annotations

import asyncio
import email
import imaplib
import re
import time
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime
from typing import Any

import pyotp
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import AuditLog, InventoryItem, User
from app.services import orders, vault


class OtpError(Exception):
    pass


def totp_now(secret: str) -> tuple[str, int]:
    totp = pyotp.TOTP(secret)
    remaining = totp.interval - (int(time.time()) % totp.interval)
    return totp.now(), remaining


def _extract_text(msg: email.message.Message) -> str:
    if msg.is_multipart():
        parts = []
        for part in msg.walk():
            if part.get_content_type() in {"text/plain", "text/html"}:
                payload = part.get_payload(decode=True)
                if payload:
                    parts.append(payload.decode(part.get_content_charset() or "utf-8", errors="ignore"))
        return "\n".join(parts)
    payload = msg.get_payload(decode=True)
    return payload.decode(msg.get_content_charset() or "utf-8", errors="ignore") if payload else ""


OTP_KEYWORDS = (
    "verification",
    "verify",
    "one-time",
    "otp",
    "passcode",
    "login code",
    "sign in",
    "sign-in",
    "security code",
    "کد ورود",
    "کد تأیید",
    "کد تایید",
)

OTP_CONTEXT_RE = re.compile(
    r"(?:code|otp|passcode|pin|کد(?:\s+ورود|\s+تأیید|\s+تایید)?)\s*(?:is\s*[:\-–—]?|[:\-–—])\s*(\d{6})(?!\d)",
    re.IGNORECASE,
)


def extract_otp_from_message(
    msg: email.message.Message,
    *,
    expected_sender: str | None = None,
    max_age_minutes: int = 15,
    now: datetime | None = None,
) -> str | None:
    sender = (msg.get("From") or "").lower()
    if expected_sender and expected_sender.lower() not in sender:
        return None
    date_header = msg.get("Date")
    if date_header:
        try:
            msg_dt = parsedate_to_datetime(date_header)
            if msg_dt.tzinfo is None:
                msg_dt = msg_dt.replace(tzinfo=UTC)
            current = now or datetime.now(UTC)
            if current - msg_dt > timedelta(minutes=max_age_minutes):
                return None
        except (TypeError, ValueError):
            pass

    subject = (msg.get("Subject") or "").lower()
    body = _extract_text(msg)
    body_lower = body.lower()
    is_relevant = any(kw in subject or kw in body_lower for kw in OTP_KEYWORDS)
    if not is_relevant:
        return None

    context_match = OTP_CONTEXT_RE.search(body)
    if context_match:
        return context_match.group(1)

    if any(kw in subject for kw in OTP_KEYWORDS):
        codes = re.findall(r"(?<!\d)(\d{6})(?!\d)", body)
        if codes:
            return codes[0]
    return None


def _fetch_email_code_sync(payload: dict[str, Any]) -> str | None:
    user = payload.get("recovery_email")
    password = payload.get("recovery_password")
    if not user or not password:
        return None
    host = payload.get("imap_host") or "imap.gmail.com"
    expected_sender = payload.get("otp_sender")
    mail = imaplib.IMAP4_SSL(host, timeout=15)
    try:
        mail.login(user, password)
        mail.select("INBOX")
        typ, data = mail.search(None, "ALL")
        if typ != "OK" or not data or not data[0]:
            return None
        ids = data[0].split()[-12:]
        for num in reversed(ids):
            typ, msg_data = mail.fetch(num, "(RFC822)")
            if typ != "OK" or not msg_data or not isinstance(msg_data[0], tuple):
                continue
            msg = email.message_from_bytes(msg_data[0][1])
            code = extract_otp_from_message(msg, expected_sender=expected_sender)
            if code:
                return code
        return None
    finally:
        try:
            mail.logout()
        except Exception:  # noqa: BLE001
            pass


async def get_order_otp(session: AsyncSession, user: User, order_id: str) -> dict[str, Any]:
    settings = get_settings()
    order = await orders.get_owned_order(session, user, order_id)
    if order.status != "delivered" or not order.inventory_item_id:
        raise OtpError("این سفارش هنوز تحویل نشده است")
    if order.expires_at is not None:
        expires = order.expires_at if order.expires_at.tzinfo else order.expires_at.replace(tzinfo=UTC)
        if expires < datetime.now(UTC):
            raise OtpError("مهلت گارانتی این سفارش به پایان رسیده است")
    item = await session.get(InventoryItem, order.inventory_item_id)
    if item is None:
        raise OtpError("اکانت مربوط به این سفارش پیدا نشد")
    payload = vault.decrypt_item(item.encrypted_payload)

    session.add(AuditLog(actor_id=user.id, action="otp_access", entity="order", entity_id=order.id, meta={}))

    if settings.otp_email_enabled and payload.get("recovery_email"):
        try:
            code = await asyncio.to_thread(_fetch_email_code_sync, payload)
        except Exception:  # noqa: BLE001
            code = None
        if code:
            await session.commit()
            return {"code": code, "source": "email", "seconds_remaining": 60, "expires_at": None}

    secret = payload.get("totp_secret")
    if not secret:
        await session.commit()
        raise OtpError("برای این اکانت کد ورود خودکار تنظیم نشده است؛ لطفاً از پشتیبانی درخواست کد کنید")
    code, remaining = totp_now(secret)
    await session.commit()
    return {"code": code, "source": "totp", "seconds_remaining": remaining, "expires_at": None}
