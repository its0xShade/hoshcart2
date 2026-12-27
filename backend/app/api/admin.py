from __future__ import annotations

import csv
import io
import json
from datetime import UTC, datetime, timedelta

import pyotp
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.orders import serialize_order
from app.core.db import get_session
from app.core.deps import require_admin
from app.models import (
    AuthToken,
    InventoryItem,
    Order,
    Plan,
    Product,
    ReplacementRequest,
    StockAlert,
    User,
)
from app.schemas.schemas import (
    AdminStatsOut,
    InventoryBulkIn,
    InventoryItemOut,
    OrderOut,
    PlanIn,
    ProductIn,
    ReplacementOut,
    UserOut,
    UserStatusIn,
)
from app.services import audit, notifications
from app.services import inventory as inventory_service

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/stats", response_model=AdminStatsOut)
async def stats(session: AsyncSession = Depends(get_session)) -> AdminStatsOut:
    now = datetime.now(UTC)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    revenue = await session.scalar(
        select(func.coalesce(func.sum(Order.amount_irr), 0)).where(Order.status == "delivered")
    )
    revenue_today = await session.scalar(
        select(func.coalesce(func.sum(Order.amount_irr), 0)).where(
            Order.status == "delivered", Order.paid_at >= today_start
        )
    )
    orders_total = await session.scalar(select(func.count()).select_from(Order))
    orders_today = await session.scalar(select(func.count()).select_from(Order).where(Order.created_at >= today_start))
    orders_paid = await session.scalar(select(func.count()).select_from(Order).where(Order.status == "delivered"))
    users_total = await session.scalar(select(func.count()).select_from(User))
    stock_available = await session.scalar(
        select(func.count()).select_from(InventoryItem).where(InventoryItem.status == "available")
    )
    pending_replacements = await session.scalar(
        select(func.count()).select_from(ReplacementRequest).where(ReplacementRequest.status == "pending")
    )

    by_day: list[dict] = []
    for offset in range(6, -1, -1):
        day_start = (today_start - timedelta(days=offset))
        day_end = day_start + timedelta(days=1)
        total = await session.scalar(
            select(func.coalesce(func.sum(Order.amount_irr), 0)).where(
                Order.status == "delivered", Order.paid_at >= day_start, Order.paid_at < day_end
            )
        )
        count = await session.scalar(
            select(func.count()).select_from(Order).where(Order.paid_at >= day_start, Order.paid_at < day_end)
        )
        by_day.append({"date": day_start.strftime("%Y-%m-%d"), "revenue_irr": int(total or 0), "orders": int(count or 0)})

    return AdminStatsOut(
        revenue_irr=int(revenue or 0),
        revenue_today_irr=int(revenue_today or 0),
        orders_total=int(orders_total or 0),
        orders_today=int(orders_today or 0),
        orders_paid=int(orders_paid or 0),
        users_total=int(users_total or 0),
        stock_available=int(stock_available or 0),
        pending_replacements=int(pending_replacements or 0),
        revenue_by_day=by_day,
    )


@router.post("/products", status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    existing = await session.scalar(select(Product).where(Product.slug == payload.slug))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="این اسلاگ قبلاً ثبت شده است")
    product = Product(**payload.model_dump())
    session.add(product)
    await session.flush()
    audit.log(session, admin.id, "product_create", entity="product", entity_id=product.id, meta={"slug": product.slug})
    await session.commit()
    return {"id": product.id, "slug": product.slug}


@router.put("/products/{product_id}")
async def update_product(
    product_id: str,
    payload: ProductIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    product = await session.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    for key, value in payload.model_dump().items():
        setattr(product, key, value)
    audit.log(session, admin.id, "product_update", entity="product", entity_id=product.id, meta={"slug": product.slug})
    await session.commit()
    return {"id": product.id}


@router.post("/plans", status_code=status.HTTP_201_CREATED)
async def create_plan(
    payload: PlanIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    product = await session.get(Product, payload.product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    plan = Plan(**payload.model_dump())
    session.add(plan)
    await session.flush()
    audit.log(session, admin.id, "plan_create", entity="plan", entity_id=plan.id, meta={"product_id": product.id})
    await session.commit()
    return {"id": plan.id}


@router.put("/plans/{plan_id}")
async def update_plan(
    plan_id: str,
    payload: PlanIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    plan = await session.get(Plan, plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")
    for key, value in payload.model_dump().items():
        setattr(plan, key, value)
    audit.log(session, admin.id, "plan_update", entity="plan", entity_id=plan.id)
    await session.commit()
    return {"id": plan.id}


@router.post("/inventory", status_code=status.HTTP_201_CREATED)
async def add_inventory(
    payload: InventoryBulkIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    plan = await session.get(Plan, payload.plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")
    try:
        added = await inventory_service.add_items(session, payload.plan_id, payload.items)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None
    audit.log(session, admin.id, "inventory_add", entity="plan", entity_id=plan.id, meta={"added": added})
    if added > 0:
        product = await session.get(Product, plan.product_id)
        alerts = (
            await session.execute(
                select(StockAlert).where(
                    StockAlert.status == "pending",
                    or_(StockAlert.plan_id == plan.id, StockAlert.plan_id.is_(None)),
                    StockAlert.product_id == plan.product_id,
                )
            )
        ).scalars().all()
        now = datetime.now(UTC)
        for alert in alerts:
            notifications.enqueue(
                session,
                "back_in_stock",
                {"product_name": product.name if product else "", "slug": product.slug if product else ""},
                user_id=alert.user_id,
                telegram_id=alert.telegram_id,
                email=alert.email,
            )
            alert.status = "notified"
            alert.notified_at = now
    await session.commit()
    return {"added": added}


class InventoryImportIn(BaseModel):
    plan_id: str
    format: str = "csv"  # csv | json
    content: str


@router.post("/inventory/import", status_code=status.HTTP_201_CREATED)
async def import_inventory(
    payload: InventoryImportIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    plan = await session.get(Plan, payload.plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")
    items: list[dict] = []
    errors: list[str] = []
    fmt = payload.format.lower().strip()
    if fmt == "json":
        try:
            raw = json.loads(payload.content)
            if not isinstance(raw, list):
                raise ValueError("JSON باید آرایه‌ای از آبجکت‌ها باشد")
            candidates = raw
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"JSON نامعتبر: {exc}") from None
    elif fmt == "csv":
        reader = csv.DictReader(io.StringIO(payload.content.strip()))
        candidates = list(reader)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="فرمت باید csv یا json باشد")

    for idx, row in enumerate(candidates, start=1):
        if not isinstance(row, dict) or not row.get("email") or not row.get("password"):
            errors.append(f"ردیف {idx}: ایمیل یا رمز عبور خالی است")
            continue
        secret = (row.get("totp_secret") or "").strip()
        if secret:
            try:
                pyotp.TOTP(secret).now()
            except Exception:  # noqa: BLE001
                errors.append(f"ردیف {idx}: کلید totp_secret نامعتبر است")
                continue
        items.append({k: str(v).strip() for k, v in row.items() if v is not None})

    added = await inventory_service.add_items(session, payload.plan_id, items) if items else 0
    audit.log(session, admin.id, "inventory_import", entity="plan", entity_id=plan.id, meta={"added": added, "errors": len(errors)})
    await session.commit()
    return {"added": added, "errors": errors}


@router.get("/analytics")
async def admin_analytics(session: AsyncSession = Depends(get_session)) -> dict:
    total_orders = int(await session.scalar(select(func.count()).select_from(Order)) or 0)
    delivered_orders = int(
        await session.scalar(select(func.count()).select_from(Order).where(Order.status == "delivered")) or 0
    )
    total_revenue = int(
        await session.scalar(
            select(func.coalesce(func.sum(Order.amount_irr), 0)).where(Order.status == "delivered")
        )
        or 0
    )
    total_discounts = int(
        await session.scalar(
            select(func.coalesce(func.sum(Order.discount_irr), 0)).where(Order.status == "delivered")
        )
        or 0
    )
    conversion_rate = round((delivered_orders / total_orders) * 100, 1) if total_orders > 0 else 0.0

    top_rows = (
        await session.execute(
            select(Order.plan_id, func.count(Order.id), func.coalesce(func.sum(Order.amount_irr), 0))
            .where(Order.status == "delivered")
            .group_by(Order.plan_id)
            .order_by(func.count(Order.id).desc())
            .limit(5)
        )
    ).all()
    top_plans = []
    for plan_id, count, rev in top_rows:
        plan = await session.get(Plan, plan_id)
        product = await session.get(Product, plan.product_id) if plan else None
        top_plans.append(
            {
                "plan_id": plan_id,
                "plan_name": plan.name if plan else "",
                "product_name": product.name if product else "",
                "orders": int(count),
                "revenue_irr": int(rev),
            }
        )

    plans = (await session.execute(select(Plan).where(Plan.is_active.is_(True)))).scalars().all()
    stock_map = await inventory_service.available_counts(session, [p.id for p in plans])
    low_stock = []
    for p in plans:
        qty = stock_map.get(p.id, 0)
        if qty <= 2:
            product = await session.get(Product, p.product_id)
            low_stock.append(
                {"plan_id": p.id, "plan_name": p.name, "product_name": product.name if product else "", "stock": qty}
            )

    return {
        "total_orders": total_orders,
        "delivered_orders": delivered_orders,
        "conversion_rate": conversion_rate,
        "total_revenue_irr": total_revenue,
        "total_discounts_irr": total_discounts,
        "top_plans": top_plans,
        "low_stock": low_stock,
    }


@router.get("/inventory", response_model=list[InventoryItemOut])
async def list_inventory(
    plan_id: str | None = Query(default=None),
    item_status: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, le=500),
    session: AsyncSession = Depends(get_session),
) -> list[InventoryItemOut]:
    stmt = select(InventoryItem).order_by(InventoryItem.created_at.desc()).limit(limit)
    if plan_id:
        stmt = stmt.where(InventoryItem.plan_id == plan_id)
    if item_status:
        stmt = stmt.where(InventoryItem.status == item_status)
    rows = (await session.execute(stmt)).scalars().all()
    return [InventoryItemOut.model_validate(item) for item in rows]


@router.get("/orders", response_model=list[OrderOut])
async def list_orders(
    order_status: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, le=500),
    session: AsyncSession = Depends(get_session),
) -> list[OrderOut]:
    stmt = select(Order).order_by(Order.created_at.desc()).limit(limit)
    if order_status:
        stmt = stmt.where(Order.status == order_status)
    rows = (await session.execute(stmt)).scalars().all()
    return [await serialize_order(session, order) for order in rows]


@router.get("/replacements", response_model=list[ReplacementOut])
async def list_replacements(session: AsyncSession = Depends(get_session)) -> list[ReplacementOut]:
    rows = (
        await session.execute(select(ReplacementRequest).order_by(ReplacementRequest.created_at.desc()).limit(200))
    ).scalars().all()
    return [ReplacementOut.model_validate(r) for r in rows]


@router.post("/replacements/{request_id}/approve", response_model=ReplacementOut)
async def approve_replacement(
    request_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> ReplacementOut:
    request = await session.get(ReplacementRequest, request_id)
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="درخواست پیدا نشد")
    if request.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="این درخواست قبلاً بررسی شده است")
    order = await session.get(Order, request.order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="سفارش پیدا نشد")
    plan = await session.get(Plan, order.plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="پلن پیدا نشد")

    old_item = await session.get(InventoryItem, order.inventory_item_id) if order.inventory_item_id else None
    new_item = await inventory_service.reserve_item(session, plan.id, order.id, 60)
    if new_item is None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="موجودی جایگزین برای این پلن وجود ندارد")
    now = datetime.now(UTC)
    if old_item is not None:
        old_item.status = "disabled"
    new_item.status = "sold"
    new_item.sold_at = now
    new_item.reserved_until = None
    new_item.warranty_until = now + timedelta(days=plan.duration_days)
    order.inventory_item_id = new_item.id
    order.expires_at = new_item.warranty_until
    request.status = "approved"
    request.resolved_at = now
    audit.log(session, admin.id, "replacement_approve", entity="replacement", entity_id=request.id)
    await session.commit()
    return ReplacementOut.model_validate(request)


@router.post("/replacements/{request_id}/reject", response_model=ReplacementOut)
async def reject_replacement(
    request_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> ReplacementOut:
    request = await session.get(ReplacementRequest, request_id)
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="درخواست پیدا نشد")
    if request.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="این درخواست قبلاً بررسی شده است")
    request.status = "rejected"
    request.resolved_at = datetime.now(UTC)
    audit.log(session, admin.id, "replacement_reject", entity="replacement", entity_id=request.id)
    await session.commit()
    return ReplacementOut.model_validate(request)


@router.get("/users", response_model=list[UserOut])
async def list_users(limit: int = Query(default=100, le=500), session: AsyncSession = Depends(get_session)) -> list[UserOut]:
    rows = (await session.execute(select(User).order_by(User.created_at.desc()).limit(limit))).scalars().all()
    user_ids = [user.id for user in rows]
    stats: dict[str, tuple[int, int]] = {}
    if user_ids:
        order_rows = (
            await session.execute(
                select(Order.user_id, func.count(Order.id), func.coalesce(func.sum(Order.amount_irr), 0))
                .where(Order.user_id.in_(user_ids), Order.status == "delivered")
                .group_by(Order.user_id)
            )
        ).all()
        stats = {user_id: (int(count or 0), int(total or 0)) for user_id, count, total in order_rows}
    result: list[UserOut] = []
    for user in rows:
        out = UserOut.model_validate(user)
        out.orders_count, out.total_spent_irr = stats.get(user.id, (0, 0))
        result.append(out)
    return result


@router.patch("/users/{user_id}/status", response_model=UserOut)
async def update_user_status(
    user_id: str,
    payload: UserStatusIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> UserOut:
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="کاربر پیدا نشد")
    if user.id == admin.id and not payload.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="نمی‌توانید حساب خودتان را مسدود کنید")
    user.is_active = payload.is_active
    if not payload.is_active:
        await session.execute(
            update(AuthToken)
            .where(AuthToken.user_id == user.id, AuthToken.kind == "refresh", AuthToken.revoked_at.is_(None))
            .values(revoked_at=datetime.now(UTC))
        )
    audit.log(
        session,
        admin.id,
        "user_ban" if not payload.is_active else "user_unban",
        entity="user",
        entity_id=user.id,
    )
    await session.commit()
    return UserOut.model_validate(user)
