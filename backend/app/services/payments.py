from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal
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
    if payment.gateway == "bnpl":
        return await _create_bnpl(payment, order, product_name)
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


async def _create_bnpl(payment: Payment, order: Order, product_name: str) -> PaymentInit:
    settings = get_settings()
    installments = max(2, settings.bnpl_installments)
    per_installment = payment.amount // installments
    if not settings.bnpl_api_key:
        url = f"{settings.api_url}/api/payments/mock/{payment.id}/pay"
        return PaymentInit(
            gateway="bnpl",
            authority=f"mock-bnpl-{payment.id[:12]}",
            payment_url=url,
            payload={
                "mock": True,
                "provider": settings.bnpl_provider,
                "installments": installments,
                "installment_amount_irr": per_installment,
            },
        )
    callback = f"{settings.payment_callback_base}/api/payments/bnpl/callback"
    provider = settings.bnpl_provider.lower().strip()
    endpoint = (
        "https://api.mydigipay.com/digipay/api/tickets/business"
        if provider == "digipay"
        else "https://api.torobpay.com/v1/payment/request"
    )
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                endpoint,
                headers={"Authorization": f"Bearer {settings.bnpl_api_key}"},
                json={
                    "amount": payment.amount,
                    "callback_url": callback,
                    "order_id": order.id,
                    "description": f"خرید اقساطی {product_name}",
                },
            )
            data = resp.json()
    except Exception as exc:  # noqa: BLE001
        raise PaymentError("درگاه اقساطی در دسترس نیست") from exc
    redirect_url = data.get("redirectUrl") or data.get("payment_url")
    ticket = data.get("ticket") or data.get("authority") or payment.id[:16]
    if resp.status_code >= 400 or not redirect_url:
        raise PaymentError("درخواست پرداخت اقساطی توسط درگاه رد شد")
    return PaymentInit(
        gateway="bnpl",
        authority=str(ticket),
        payment_url=str(redirect_url),
        payload={
            "provider": provider,
            "installments": installments,
            "installment_amount_irr": per_installment,
        },
    )


async def verify_bnpl(payment: Payment, authority: str, status: str) -> bool:
    settings = get_settings()
    if (payment.payload or {}).get("mock"):
        return True
    if status.upper() not in {"OK", "PAID", "SUCCESS"} or not settings.bnpl_api_key:
        return False
    payment.payload = {**(payment.payload or {}), "bnpl_verified_authority": authority}
    return True


def format_crypto_amount(payment: Payment) -> str:
    if payment.currency in {"USDT", "TON"}:
        return f"{Decimal(payment.amount) / Decimal(100):.2f}"
    return str(payment.amount)


def _create_crypto(payment: Payment, order: Order) -> PaymentInit:
    settings = get_settings()
    formatted_amount = format_crypto_amount(payment)
    if payment.currency == "TON" and settings.crypto_ton_wallet:
        return PaymentInit(
            gateway="crypto",
            authority=f"ton-{payment.id[:12]}",
            payment_url=f"{settings.frontend_url}/pay/crypto/{payment.id}",
            payload={
                "network": "TON",
                "address": settings.crypto_ton_wallet,
                "amount": formatted_amount,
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
                "amount": formatted_amount,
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
