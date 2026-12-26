from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

import httpx

from app.core.config import get_settings
from app.models import Order, Payment, Plan


class PaymentError(Exception):
    pass


@dataclass
class PaymentInit:
    gateway: str
    authority: str | None
    payment_url: str
    payload: dict[str, Any] = field(default_factory=dict)


def _zarinpal_base() -> str:
    settings = get_settings()
    return "https://sandbox.zarinpal.com" if settings.zarinpal_sandbox else "https://payment.zarinpal.com"


async def create_payment(payment: Payment, order: Order, plan: Plan, product_name: str = "") -> PaymentInit:
    if payment.gateway == "rial":
        return await _create_rial(payment, order, product_name)
    if payment.gateway == "crypto":
        return _create_crypto(payment, order)
    raise PaymentError(f"Unsupported gateway: {payment.gateway}")


async def _create_rial(payment: Payment, order: Order, product_name: str) -> PaymentInit:
    settings = get_settings()
    if not settings.zarinpal_merchant_id:
        url = f"{settings.api_url}/api/payments/mock/{payment.id}/pay"
        return PaymentInit(
            gateway="rial",
            authority=f"mock-{payment.id[:12]}",
            payment_url=url,
            payload={"mock": True},
        )
    base = _zarinpal_base()
    callback = f"{settings.payment_callback_base}/api/payments/zarinpal/callback"
    body = {
        "merchant_id": settings.zarinpal_merchant_id,
        "amount": payment.amount,
        "callback_url": callback,
        "description": f"خرید {product_name} — سفارش {order.id[:8]}",
        "metadata": {"order_id": order.id},
    }
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(f"{base}/pg/v4/payment/request.json", json=body)
            data = response.json()
    except Exception as exc:  # noqa: BLE001
        raise PaymentError("درگاه پرداخت در دسترس نیست") from exc
    code = (data.get("data") or {}).get("code")
    if code != 100:
        raise PaymentError(f"Zarinpal rejected the request (code={code})")
    authority = data["data"]["authority"]
    return PaymentInit(
        gateway="zarinpal",
        authority=authority,
        payment_url=f"{base}/pg/StartPay/{authority}",
        payload={"code": 100},
    )


async def verify_zarinpal(payment: Payment, authority: str, status: str) -> bool:
    settings = get_settings()
    if payment.gateway == "mock":
        return True
    if status != "OK":
        return False
    if not settings.zarinpal_merchant_id:
        return False
    base = _zarinpal_base()
    body = {"merchant_id": settings.zarinpal_merchant_id, "amount": payment.amount, "authority": authority}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(f"{base}/pg/v4/payment/verify.json", json=body)
            data = response.json()
    except Exception:  # noqa: BLE001
        return False
    code = (data.get("data") or {}).get("code")
    if code in (100, 101):
        payment.payload = {**(payment.payload or {}), "ref_id": (data.get("data") or {}).get("ref_id")}
        return True
    return False


def _create_crypto(payment: Payment, order: Order) -> PaymentInit:
    settings = get_settings()
    if payment.currency == "TON" and settings.crypto_ton_wallet:
        return PaymentInit(
            gateway="crypto",
            authority=f"ton-{payment.id[:12]}",
            payment_url=f"{settings.frontend_url}/pay/crypto/{payment.id}",
            payload={
                "network": "TON",
                "address": settings.crypto_ton_wallet,
                "amount": str(payment.amount),
                "memo": order.id,
            },
        )
    if payment.currency == "USDT" and settings.crypto_usdt_trc20_address:
        return PaymentInit(
            gateway="crypto",
            authority=f"usdt-{payment.id[:12]}",
            payment_url=f"{settings.frontend_url}/pay/crypto/{payment.id}",
            payload={
                "network": "TRC20",
                "address": settings.crypto_usdt_trc20_address,
                "amount": str(payment.amount),
                "memo": order.id,
            },
        )
    url = f"{settings.api_url}/api/payments/mock/{payment.id}/pay"
    return PaymentInit(
        gateway="crypto",
        authority=f"mock-{payment.id[:12]}",
        payment_url=url,
        payload={"mock": True},
    )
