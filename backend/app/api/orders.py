from __future__ import annotations

from html import escape

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache
from app.core.db import get_session
from app.core.deps import get_current_user
from app.models import Order, Payment, Plan, Product, User
from app.schemas.schemas import (
    CredentialsOut,
    OrderCreatedOut,
    OrderCreateIn,
    OrderOut,
    OtpOut,
    PaymentMethod,
    PaymentOut,
)
from app.services import orders as orders_service
from app.services import otp as otp_service
from app.services import payments as payments_service

router = APIRouter(prefix="/orders", tags=["orders"])


async def serialize_order(session: AsyncSession, order: Order) -> OrderOut:
    plan = await session.get(Plan, order.plan_id)
    product = await session.get(Product, plan.product_id) if plan else None
    payment_rows = (
        await session.execute(select(Payment).where(Payment.order_id == order.id).order_by(Payment.created_at))
    ).scalars().all()
    return OrderOut(
        id=order.id,
        status=order.status,
        payment_method=order.payment_method,
        currency=order.currency,
        amount_irr=order.amount_irr,
        amount_usdt=order.amount_usdt,
        discount_irr=order.discount_irr,
        promo_code=order.promo_code,
        auto_renew=order.auto_renew,
        plan_id=order.plan_id,
        created_at=order.created_at,
        paid_at=order.paid_at,
        delivered_at=order.delivered_at,
        expires_at=order.expires_at,
        renewal_of_order_id=order.renewal_of_order_id,
        product_name=product.name if product else "",
        product_slug=product.slug if product else "",
        plan_name=plan.name if plan else "",
        duration_days=plan.duration_days if plan else 0,
        payments=[PaymentOut.model_validate(p) for p in payment_rows],
    )


@router.post("", response_model=OrderCreatedOut, status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: OrderCreateIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderCreatedOut:
    plan = await session.get(Plan, payload.plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")
    try:
        order, payment = await orders_service.create_order(
            session,
            user,
            plan,
            payload.payment_method,
            renewal_of_order_id=payload.renewal_of_order_id,
            promo_code=payload.promo_code,
        )
    except orders_service.OutOfStock:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="موجودی این پلن تمام شده است") from None
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    except payments_service.PaymentError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from None
    return OrderCreatedOut(
        order=await serialize_order(session, order),
        payment=PaymentOut.model_validate(payment) if payment else None,
    )


class AutoRenewIn(BaseModel):
    enabled: bool


@router.patch("/{order_id}/auto-renew", response_model=OrderOut)
async def toggle_auto_renew(
    order_id: str,
    payload: AutoRenewIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderOut:
    try:
        order = await orders_service.get_owned_order(session, user, order_id)
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from None
    order.auto_renew = payload.enabled
    await session.commit()
    return await serialize_order(session, order)


class OrderLookupIn(BaseModel):
    order_id: str
    email: EmailStr


@router.post("/lookup")
async def guest_order_lookup(
    payload: OrderLookupIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> dict:
    client_ip = request.client.host if request.client else "unknown"
    attempts = await cache.incr(f"orders:lookup:{client_ip}", ttl=60)
    if attempts > 10:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌های پیگیری زیاد است؛ کمی صبر کنید",
        )
    order = await session.get(Order, payload.order_id.strip())
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="سفارش پیدا نشد")
    owner = await session.get(User, order.user_id)
    if owner is None or (owner.email or "").lower() != str(payload.email).lower().strip():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="سفارش پیدا نشد")
    plan = await session.get(Plan, order.plan_id)
    product = await session.get(Product, plan.product_id) if plan else None
    return {
        "id": order.id,
        "status": order.status,
        "product_name": product.name if product else "",
        "plan_name": plan.name if plan else "",
        "amount_irr": order.amount_irr,
        "discount_irr": order.discount_irr,
        "created_at": order.created_at,
        "expires_at": order.expires_at,
    }


@router.get("/{order_id}/invoice", response_class=HTMLResponse)
async def order_invoice(
    order_id: str,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> HTMLResponse:
    order = await session.get(Order, order_id)
    if order is None or (order.user_id != user.id and not user.is_admin):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="سفارش پیدا نشد")
    owner = await session.get(User, order.user_id)
    plan = await session.get(Plan, order.plan_id)
    product = await session.get(Product, plan.product_id) if plan else None
    product_name = escape(product.name if product else "محصول هوش کارت")
    plan_name = escape(plan.name if plan else "")
    customer = escape((owner.first_name or owner.email or owner.id) if owner else "")
    html = (
        '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">'
        f"<title>فاکتور سفارش {escape(order.id[:8])}</title>"
        "<style>body{font-family:Tahoma,'Vazirmatn',sans-serif;background:#f4f6fa;margin:0;padding:32px;color:#0b1526}"
        ".card{max-width:720px;margin:0 auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #e2e8f0}"
        "table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:right}"
        ".print{margin-top:24px;padding:10px 20px;background:#0284c7;color:#fff;border:0;border-radius:8px;cursor:pointer}"
        "@media print{.print{display:none}}</style></head><body><div class='card'>"
        "<h1>فاکتور فروش هوش کارت</h1>"
        f"<p>شماره سفارش: <code>{escape(order.id)}</code></p>"
        f"<p>مشتری: {customer}</p>"
        f"<p>وضعیت: {escape(order.status)}</p>"
        "<table><thead><tr><th>شرح</th><th>تخفیف (ریال)</th><th>مبلغ نهایی (ریال)</th></tr></thead>"
        f"<tbody><tr><td>{product_name} — {plan_name}</td><td>{order.discount_irr:,}</td>"
        f"<td><strong>{order.amount_irr:,}</strong></td></tr></tbody></table>"
        "<button class='print' onclick='window.print()'>چاپ / ذخیره PDF</button>"
        "</div></body></html>"
    )
    return HTMLResponse(content=html)


@router.get("", response_model=list[OrderOut])
async def my_orders(
    user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> list[OrderOut]:
    rows = (
        await session.execute(select(Order).where(Order.user_id == user.id).order_by(Order.created_at.desc()))
    ).scalars().all()
    return [await serialize_order(session, order) for order in rows]


@router.get("/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: str, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> OrderOut:
    try:
        order = await orders_service.get_owned_order(session, user, order_id)
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from None
    return await serialize_order(session, order)


@router.post("/{order_id}/cancel", response_model=OrderOut)
async def cancel_order(
    order_id: str, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> OrderOut:
    try:
        order = await orders_service.cancel_order(session, user, order_id)
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    return await serialize_order(session, order)


@router.get("/{order_id}/credentials", response_model=CredentialsOut)
async def order_credentials(
    order_id: str, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> CredentialsOut:
    try:
        data = await orders_service.get_credentials(session, user, order_id)
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    return CredentialsOut(**data)


@router.get("/{order_id}/otp", response_model=OtpOut)
async def order_otp(
    order_id: str, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> OtpOut:
    attempts = await cache.incr(f"otp:rate:{user.id}:{order_id}", ttl=60)
    if attempts > 10:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌های کد ورود زیاد است؛ کمی صبر کنید",
        )
    try:
        data = await otp_service.get_order_otp(session, user, order_id)
    except (orders_service.OrderError, otp_service.OtpError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    return OtpOut(**data)


class RenewIn(BaseModel):
    payment_method: PaymentMethod = "wallet"


@router.post("/{order_id}/renew", response_model=OrderCreatedOut, status_code=status.HTTP_201_CREATED)
async def renew_order(
    order_id: str,
    payload: RenewIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> OrderCreatedOut:
    try:
        original = await orders_service.get_owned_order(session, user, order_id)
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from None
    plan = await session.get(Plan, original.plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")
    try:
        order, payment = await orders_service.create_order(
            session, user, plan, payload.payment_method, renewal_of_order_id=order_id
        )
    except orders_service.OrderError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    except payments_service.PaymentError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from None
    return OrderCreatedOut(
        order=await serialize_order(session, order),
        payment=PaymentOut.model_validate(payment) if payment else None,
    )
