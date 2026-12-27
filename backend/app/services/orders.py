from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import InventoryItem, Order, Payment, Plan, Product, User
from app.services import inventory, notifications, payments, promos, referral, vault, wallet
from app.services.wallet import InsufficientBalance


class OutOfStock(Exception):
    pass


class OrderError(Exception):
    pass


def _now() -> datetime:
    return datetime.now(UTC)


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value if value.tzinfo else value.replace(tzinfo=UTC)


async def create_order(
    session: AsyncSession,
    user: User,
    plan: Plan,
    payment_method: str,
    *,
    renewal_of_order_id: str | None = None,
    promo_code: str | None = None,
) -> tuple[Order, Payment | None]:
    settings = get_settings()
    if not plan.is_active:
        raise OrderError("این پلن در حال حاضر فعال نیست")

    renewal_source: Order | None = None
    if renewal_of_order_id:
        renewal_source = await session.get(Order, renewal_of_order_id)
        if renewal_source is None or renewal_source.user_id != user.id:
            raise OrderError("سفارش قابل تمدید پیدا نشد")
        if renewal_source.status != "delivered":
            raise OrderError("فقط سفارش‌های تحویل‌شده قابل تمدید هستند")
        if renewal_source.plan_id != plan.id:
            raise OrderError("پلن تمدید باید با سفارش قبلی یکسان باشد")

    discount_irr = 0
    applied_promo_code: str | None = None
    applied_promo_id: str | None = None
    final_price_irr = plan.price_irr
    if promo_code:
        try:
            promo_obj, discount_irr, final_price_irr = await promos.validate_promo(session, promo_code, plan)
        except promos.PromoError as exc:
            raise OrderError(str(exc)) from exc
        applied_promo_code = promo_obj.code
        applied_promo_id = promo_obj.id

    if payment_method == "bnpl":
        if not settings.bnpl_enabled:
            raise OrderError("پرداخت اقساطی در حال حاضر غیرفعال است")
        if final_price_irr < settings.bnpl_min_irr:
            min_toman = settings.bnpl_min_irr // 10
            raise OrderError(f"حداقل مبلغ برای خرید اقساطی {min_toman:,} تومان است")

    currency = "USDT" if payment_method == "crypto" else "IRR"
    order = Order(
        user_id=user.id,
        plan_id=plan.id,
        payment_method=payment_method,
        currency=currency,
        amount_irr=final_price_irr,
        amount_usdt=plan.price_usdt,
        discount_irr=discount_irr,
        promo_code=applied_promo_code,
        status="pending_payment",
        renewal_of_order_id=renewal_of_order_id,
    )
    session.add(order)
    await session.flush()

    if applied_promo_id is not None:
        await promos.consume_promo(session, applied_promo_id)

    if renewal_source is not None:
        order.inventory_item_id = renewal_source.inventory_item_id
    else:
        item = await inventory.reserve_item(session, plan.id, order.id, settings.reservation_ttl_seconds)
        if item is None:
            raise OutOfStock()
        order.inventory_item_id = item.id

    if payment_method == "wallet":
        if final_price_irr > 0:
            try:
                await wallet.debit(
                    session,
                    user,
                    final_price_irr,
                    kind="purchase",
                    reference=order.id,
                    description=f"خرید {plan.name}",
                )
            except InsufficientBalance as exc:
                raise OrderError("موجودی کیف پول کافی نیست") from exc
        payment = Payment(
            order_id=order.id,
            user_id=user.id,
            gateway="wallet",
            kind="order",
            amount=final_price_irr,
            currency="IRR",
            status="pending",
        )
        session.add(payment)
        await session.flush()
        await mark_paid(session, payment, reference="wallet")
        return order, payment

    if payment_method == "bnpl":
        amount, pay_currency = final_price_irr, "IRR"
        gateway = "bnpl"
    elif payment_method == "rial":
        amount, pay_currency = final_price_irr, "IRR"
        gateway = "rial"
    else:
        amount, pay_currency = int(plan.price_usdt * 100), "USDT"
        gateway = "crypto"

    payment = Payment(
        order_id=order.id,
        user_id=user.id,
        gateway=gateway,
        kind="order",
        amount=amount,
        currency=pay_currency,
        status="pending",
    )
    session.add(payment)
    await session.flush()

    product = await session.get(Product, plan.product_id)
    init = await payments.create_payment(payment, order, plan, product.name if product else "")
    payment.authority = init.authority
    payment.payment_url = init.payment_url
    payment.payload = init.payload
    await session.commit()
    return order, payment


async def mark_paid(session: AsyncSession, payment: Payment, *, reference: str | None = None) -> Payment:
    if payment.status == "paid":
        return payment
    settings = get_settings()
    now = _now()
    payment.status = "paid"
    payment.verified_at = now
    if reference:
        payment.payload = {**(payment.payload or {}), "reference": reference}

    if payment.kind == "topup":
        user = await session.get(User, payment.user_id)
        if user is not None:
            await wallet.credit(
                session, user, payment.amount, kind="topup", reference=payment.id, description="شارژ کیف پول"
            )
        await session.commit()
        return payment

    order = await session.get(Order, payment.order_id) if payment.order_id else None
    if order is None:
        await session.commit()
        return payment
    if order.status in {"paid", "delivered"}:
        await session.commit()
        return payment

    plan = await session.get(Plan, order.plan_id)
    product = await session.get(Product, plan.product_id) if plan else None
    duration_days = plan.duration_days if plan else settings.warranty_days_default

    if order.renewal_of_order_id:
        original = await session.get(Order, order.renewal_of_order_id)
        if original is not None:
            base = _as_utc(original.expires_at) or now
            new_expiry = max(base, now) + timedelta(days=duration_days)
            original.expires_at = new_expiry
            item = await session.get(InventoryItem, original.inventory_item_id) if original.inventory_item_id else None
            if item is not None:
                item.warranty_until = new_expiry
            order.inventory_item_id = original.inventory_item_id
            order.expires_at = new_expiry
    else:
        item = await session.get(InventoryItem, order.inventory_item_id) if order.inventory_item_id else None
        if item is not None:
            warranty_until = now + timedelta(days=duration_days)
            item.status = "sold"
            item.sold_at = now
            item.reserved_until = None
            item.warranty_until = warranty_until
            order.expires_at = warranty_until

    order.status = "delivered"
    order.paid_at = now
    order.delivered_at = now

    await referral.reward_referrer(session, order)

    buyer = await session.get(User, order.user_id)
    buyer_email = buyer.email if buyer else None
    expires_label = order.expires_at.strftime("%Y-%m-%d") if order.expires_at else ""
    if order.renewal_of_order_id:
        notifications.enqueue(
            session,
            "renewal_confirmed",
            {
                "order_id": order.id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
                "expires_at": expires_label,
            },
            user_id=order.user_id,
            email=buyer_email,
        )

    if settings.telegram_live_feed_chat_id:
        notifications.enqueue(
            session,
            "live_order_feed",
            {
                "chat_id": settings.telegram_live_feed_chat_id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
                "is_renewal": bool(order.renewal_of_order_id),
            },
        )
    else:
        notifications.enqueue(
            session,
            "order_paid",
            {
                "order_id": order.id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
            },
            user_id=order.user_id,
            email=buyer_email,
        )

    if settings.telegram_live_feed_chat_id:
        notifications.enqueue(
            session,
            "live_order_feed",
            {
                "chat_id": settings.telegram_live_feed_chat_id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
                "is_renewal": bool(order.renewal_of_order_id),
            },
        )
    if settings.telegram_admin_chat_id:
        notifications.enqueue(
            session,
            "admin_new_order",
            {
                "order_id": order.id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
                "amount_irr": order.amount_irr,
            },
            telegram_id=int(settings.telegram_admin_chat_id),
        )
    await session.commit()
    return payment


async def cancel_order(session: AsyncSession, user: User, order_id: str) -> Order:
    order = await session.get(Order, order_id)
    if order is None or order.user_id != user.id:
        raise OrderError("سفارش پیدا نشد")
    if order.status != "pending_payment":
        raise OrderError("این سفارش قابل لغو نیست")
    order.status = "cancelled"
    order.cancelled_at = _now()
    if order.inventory_item_id and not order.renewal_of_order_id:
        item = await session.get(InventoryItem, order.inventory_item_id)
        if item is not None and item.status == "reserved" and item.order_id == order.id:
            await inventory.release_item(session, item)
    payments_list = (
        await session.execute(select(Payment).where(Payment.order_id == order.id, Payment.status == "pending"))
    ).scalars().all()
    for payment in payments_list:
        payment.status = "expired"
    await session.commit()
    return order


async def release_expired(session: AsyncSession) -> int:
    now = _now()
    rows = (
        await session.execute(
            select(Order, InventoryItem)
            .join(InventoryItem, InventoryItem.id == Order.inventory_item_id)
            .where(
                Order.status == "pending_payment",
                Order.renewal_of_order_id.is_(None),
                InventoryItem.status == "reserved",
                InventoryItem.reserved_until < now,
            )
        )
    ).all()
    released = 0
    for order, item in rows:
        order.status = "expired"
        order.cancelled_at = now
        await inventory.release_item(session, item)
        pending = (
            await session.execute(select(Payment).where(Payment.order_id == order.id, Payment.status == "pending"))
        ).scalars().all()
        for payment in pending:
            payment.status = "expired"
        released += 1
    if released:
        await session.commit()
    return released


async def get_owned_order(session: AsyncSession, user: User, order_id: str) -> Order:
    order = await session.get(Order, order_id)
    if order is None or order.user_id != user.id:
        raise OrderError("سفارش پیدا نشد")
    return order


async def get_credentials(session: AsyncSession, user: User, order_id: str) -> dict:
    order = await get_owned_order(session, user, order_id)
    if order.status != "delivered" or not order.inventory_item_id:
        raise OrderError("این سفارش هنوز تحویل نشده است")
    item = await session.get(InventoryItem, order.inventory_item_id)
    if item is None:
        raise OrderError("اکانت مربوط به این سفارش پیدا نشد")
    payload = vault.decrypt_item(item.encrypted_payload)
    return {
        "email": payload.get("email", ""),
        "password": payload.get("password", ""),
        "notes": payload.get("notes"),
        "warranty_until": order.expires_at,
    }


async def renew_reminders(session: AsyncSession) -> int:
    settings = get_settings()
    now = _now()
    horizon = now + timedelta(days=settings.renewal_reminder_days)
    rows = (
        await session.execute(
            select(Order)
            .where(
                Order.status == "delivered",
                Order.expires_at.is_not(None),
                Order.expires_at <= horizon,
                Order.expires_at > now,
                Order.renewal_reminder_sent_at.is_(None),
            )
            .limit(100)
        )
    ).scalars().all()
    count = 0
    for order in rows:
        plan = await session.get(Plan, order.plan_id)
        product = await session.get(Product, plan.product_id) if plan else None
        buyer = await session.get(User, order.user_id)
        expires_at = _as_utc(order.expires_at)
        days_left = max(0, (expires_at - now).days) if expires_at else 0
        notifications.enqueue(
            session,
            "renewal_reminder",
            {
                "order_id": order.id,
                "product_name": product.name if product else "",
                "plan_name": plan.name if plan else "",
                "expires_at": expires_at.strftime("%Y-%m-%d") if expires_at else "",
                "days_left": days_left,
                "renew_url": f"{settings.frontend_url}/orders/{order.id}",
            },
            user_id=order.user_id,
            email=buyer.email if buyer else None,
        )
        order.renewal_reminder_sent_at = now
        count += 1
    if count:
        await session.commit()
    return count


async def process_auto_renewals(session: AsyncSession) -> int:
    now = _now()
    horizon = now + timedelta(hours=24)
    rows = (
        await session.execute(
            select(Order)
            .where(
                Order.status == "delivered",
                Order.auto_renew.is_(True),
                Order.expires_at.is_not(None),
                Order.expires_at <= horizon,
                Order.expires_at > now,
            )
            .limit(50)
        )
    ).scalars().all()
    renewed = 0
    for order in rows:
        user = await session.get(User, order.user_id)
        plan = await session.get(Plan, order.plan_id)
        if user is None or plan is None or not plan.is_active:
            continue
        if (user.wallet_balance or 0) < plan.price_irr:
            continue
        try:
            await create_order(session, user, plan, "wallet", renewal_of_order_id=order.id)
            renewed += 1
        except Exception:  # noqa: BLE001
            continue
    return renewed
