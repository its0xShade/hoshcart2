from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import InventoryItem
from app.services.vault import encrypt_item


async def add_items(session: AsyncSession, plan_id: str, payloads: list[dict]) -> int:
    count = 0
    for payload in payloads:
        if not payload.get("email") or not payload.get("password"):
            raise ValueError("Each inventory item needs at least email and password")
        session.add(InventoryItem(plan_id=plan_id, encrypted_payload=encrypt_item(payload), status="available"))
        count += 1
    return count


async def available_count(session: AsyncSession, plan_id: str) -> int:
    return int(
        await session.scalar(
            select(func.count())
            .select_from(InventoryItem)
            .where(InventoryItem.plan_id == plan_id, InventoryItem.status == "available")
        )
        or 0
    )


async def available_counts(session: AsyncSession, plan_ids: list[str]) -> dict[str, int]:
    if not plan_ids:
        return {}
    rows = await session.execute(
        select(InventoryItem.plan_id, func.count())
        .where(InventoryItem.plan_id.in_(plan_ids), InventoryItem.status == "available")
        .group_by(InventoryItem.plan_id)
    )
    return {plan_id: int(count) for plan_id, count in rows.all()}


async def reserve_item(
    session: AsyncSession, plan_id: str, order_id: str, ttl_seconds: int
) -> InventoryItem | None:
    """Atomically claim one available item for an order using row-level locking."""
    stmt = (
        select(InventoryItem)
        .where(InventoryItem.plan_id == plan_id, InventoryItem.status == "available")
        .order_by(InventoryItem.created_at)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    item = (await session.execute(stmt)).scalar_one_or_none()
    if item is None:
        return None
    item.status = "reserved"
    item.order_id = order_id
    item.reserved_until = datetime.now(UTC) + timedelta(seconds=ttl_seconds)
    return item


async def release_item(session: AsyncSession, item: InventoryItem) -> None:
    item.status = "available"
    item.order_id = None
    item.reserved_until = None
