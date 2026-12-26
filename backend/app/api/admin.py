from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.orders import serialize_order
from app.core.db import get_session
from app.core.deps import require_admin
from app.models import (
    InventoryItem,
    Order,
    Plan,
    Product,
    ReplacementRequest,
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
)
from app.services import audit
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
    await session.commit()
    return {"added": added}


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
