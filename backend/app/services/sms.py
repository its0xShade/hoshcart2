from __future__ import annotations

import logging
import re

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
_PHONE_RE = re.compile(r"^09\d{9}$")


def normalize_iran_phone(raw: str) -> str:
    """Normalize an Iranian mobile number to 09xxxxxxxxx format."""
    cleaned = raw.translate(_PERSIAN_DIGITS).strip()
    cleaned = re.sub(r"[\s\-().]+", "", cleaned)
    if cleaned.startswith("+98"):
        cleaned = "0" + cleaned[3:]
    elif cleaned.startswith("0098"):
        cleaned = "0" + cleaned[4:]
    elif cleaned.startswith("98") and len(cleaned) == 12:
        cleaned = "0" + cleaned[2:]
    elif cleaned.startswith("9") and len(cleaned) == 10:
        cleaned = "0" + cleaned
    if not _PHONE_RE.match(cleaned):
        raise ValueError("شماره موبایل معتبر نیست (مثال: 09123456789)")
    return cleaned


async def send_otp_sms(phone: str, code: str) -> bool:
    """Send a login OTP via configured SMS provider, or log in mock/dev mode."""
    settings = get_settings()
    provider = settings.sms_provider.lower().strip()
    if provider == "kavenegar" and settings.sms_api_key:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                if settings.sms_template:
                    url = f"https://api.kavenegar.com/v1/{settings.sms_api_key}/verify/lookup.json"
                    resp = await client.post(
                        url,
                        data={"receptor": phone, "token": code, "template": settings.sms_template},
                    )
                else:
                    url = f"https://api.kavenegar.com/v1/{settings.sms_api_key}/sms/send.json"
                    resp = await client.post(
                        url,
                        data={
                            "receptor": phone,
                            "sender": settings.sms_sender,
                            "message": f"کد ورود هوش کارت: {code}",
                        },
                    )
                return resp.status_code == 200
        except Exception:  # noqa: BLE001
            logger.exception("Kavenegar SMS send failed")
            return False

    if provider == "melipayamak" and settings.sms_api_key:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    f"https://console.melipayamak.com/api/send/otp/{settings.sms_api_key}",
                    json={"to": phone, "args": [code]},
                )
                return resp.status_code == 200
        except Exception:  # noqa: BLE001
            logger.exception("Melipayamak SMS send failed")
            return False

    logger.info("Mock SMS OTP for %s: %s", phone, code)
    return True
