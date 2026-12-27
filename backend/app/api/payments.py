from __future__ import annotations

import hmac
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_session
from app.core.deps import get_current_user
from app.models import Order, Payment, User
from app.schemas.schemas import PaymentOut, ReferralOut, TopupIn, WalletOut, WalletTransactionOut
from app.services import orders as orders_service
from app.services import payments as payments_service
from app.services import referral, wallet

router = APIRouter(tags=["payments"])


def _frontend_base(request: Request) -> str:
    settings = get_settings()
    referer = request.headers.get("referer") or ""
    if referer:
        parsed = urlparse(referer)
        if parsed.scheme in ("http", "https") and parsed.netloc:
            origin = f"{parsed.scheme}://{parsed.netloc}"
            allowed = {settings.frontend_url.rstrip("/"), *[o.rstrip("/") for o in settings.cors_origin_list]}
            if origin in allowed or parsed.hostname in ("localhost", "127.0.0.1"):
                return origin
    return settings.frontend_url.rstrip("/")


@router.get("/payments/{payment_id}", response_model=PaymentOut)
async def get_payment(
    payment_id: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> PaymentOut:
    payment = await session.get(Payment, payment_id)
    if payment is None or (payment.user_id != user.id and not user.is_admin):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پرداخت پیدا نشد")
    return PaymentOut.model_validate(payment)


@router.get("/payments/mock/{payment_id}/pay")
async def mock_pay(payment_id: str, request: Request, session: AsyncSession = Depends(get_session)) -> RedirectResponse:
    settings = get_settings()
    payment = await session.get(Payment, payment_id)
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پرداخت پیدا نشد")
    if not (payment.payload or {}).get("mock") or settings.is_production:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="پرداخت آزمایشی در دسترس نیست")
    await orders_service.mark_paid(session, payment, reference="mock")
    base = _frontend_base(request)
    if payment.kind == "topup":
        return RedirectResponse(f"{base}/dashboard/wallet?paid=1", status_code=302)
    return RedirectResponse(f"{base}/orders/{payment.order_id}?paid=1", status_code=302)


@router.get("/payments/zarinpal/callback")
async def zarinpal_callback(
    Authority: str = "",
    Status: str = "",
    session: AsyncSession = Depends(get_session),
) -> RedirectResponse:
    settings = get_settings()
    payment = await session.scalar(select(Payment).where(Payment.authority == Authority))
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="تراکنش پیدا نشد")
    verified = await payments_service.verify_zarinpal(payment, Authority, Status)
    if verified:
        await orders_service.mark_paid(session, payment, reference=Authority)
        if payment.kind == "topup":
            return RedirectResponse(f"{settings.frontend_url}/dashboard/wallet?paid=1", status_code=302)
        return RedirectResponse(f"{settings.frontend_url}/orders/{payment.order_id}?paid=1", status_code=302)
    payment.status = "failed"
    await session.commit()
    if payment.kind == "topup":
        return RedirectResponse(f"{settings.frontend_url}/dashboard/wallet?failed=1", status_code=302)
    return RedirectResponse(f"{settings.frontend_url}/orders/{payment.order_id}?failed=1", status_code=302)


@router.get("/payments/bnpl/callback")
async def bnpl_callback(
    authority: str = "",
    status: str = "",
    session: AsyncSession = Depends(get_session),
) -> RedirectResponse:
    settings = get_settings()
    payment = await session.scalar(select(Payment).where(Payment.authority == authority))
    if payment is None:
        raise HTTPException(status_code=404, detail="تراکنش اقساطی پیدا نشد")
    verified = await payments_service.verify_bnpl(payment, authority, status)
    if verified:
        await orders_service.mark_paid(session, payment, reference=authority)
        return RedirectResponse(f"{settings.frontend_url}/orders/{payment.order_id}?paid=1", status_code=302)
    payment.status = "failed"
    await session.commit()
    return RedirectResponse(f"{settings.frontend_url}/orders/{payment.order_id}?failed=1", status_code=302)


class CryptoWebhookIn(BaseModel):
    payment_id: str
    tx_hash: str
    amount: str | None = None
    currency: str | None = None


@router.post("/payments/webhook/crypto")
async def crypto_webhook(
    payload: CryptoWebhookIn,
    x_crypto_secret: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> dict:
    settings = get_settings()
    if (
        not settings.crypto_webhook_secret
        or not x_crypto_secret
        or not hmac.compare_digest(x_crypto_secret, settings.crypto_webhook_secret)
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="امضای وب‌هوک نامعتبر است")
    tx_hash = payload.tx_hash.strip()
    if not tx_hash:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="شناسه تراکنش نامعتبر است")
    payment = await session.get(Payment, payload.payment_id)
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پرداخت پیدا نشد")

    # Reject replayed tx_hash across different payments
    existing_payments = (
        await session.execute(select(Payment).where(Payment.id != payment.id, Payment.status == "paid"))
    ).scalars().all()
    if any((p.payload or {}).get("tx_hash") == tx_hash for p in existing_payments):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="این تراکنش قبلاً ثبت شده است")

    if payload.currency and payload.currency.upper() != payment.currency.upper():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ارز پرداختی با سفارش مطابقت ندارد")

    if payload.amount is not None:
        try:
            paid_amount = Decimal(payload.amount)
        except InvalidOperation as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="مبلغ پرداختی نامعتبر است") from exc
        expected = (
            Decimal(payment.amount) / Decimal(100)
            if payment.currency in {"USDT", "TON"}
            else Decimal(payment.amount)
        )
        if paid_amount < expected:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="مبلغ پرداختی کمتر از مبلغ سفارش است")

    payment.payload = {**(payment.payload or {}), "tx_hash": tx_hash}
    await orders_service.mark_paid(session, payment, reference=tx_hash)
    return {"ok": True}


@router.post("/wallet/topup", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
async def wallet_topup(
    payload: TopupIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> PaymentOut:
    payment = Payment(
        user_id=user.id,
        gateway="rial" if payload.gateway == "rial" else "crypto",
        kind="topup",
        amount=payload.amount_irr,
        currency="IRR",
        status="pending",
    )
    session.add(payment)
    await session.flush()
    order_stub = Order(id=payment.id, user_id=user.id, plan_id="", amount_irr=payload.amount_irr)
    init = await payments_service.create_payment(payment, order_stub, None, "شارژ کیف پول")  # type: ignore[arg-type]
    payment.authority = init.authority
    payment.payment_url = init.payment_url
    payment.payload = init.payload
    await session.commit()
    return PaymentOut.model_validate(payment)


@router.get("/wallet", response_model=WalletOut)
async def get_wallet(
    user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> WalletOut:
    transactions = await wallet.list_transactions(session, user.id)
    return WalletOut(
        balance=user.wallet_balance,
        transactions=[WalletTransactionOut.model_validate(t) for t in transactions],
    )


@router.get("/referral", response_model=ReferralOut)
async def get_referral(
    user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> ReferralOut:
    return ReferralOut(**await referral.referral_summary(session, user))
