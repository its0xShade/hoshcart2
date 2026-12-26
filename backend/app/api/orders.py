from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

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
            session, user, plan, payload.payment_method, renewal_of_order_id=payload.renewal_of_order_id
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
