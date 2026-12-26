from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_session
from app.core.deps import require_admin
from app.models import (
    AuditLog,
    Notification,
    Order,
    Plan,
    Post,
    Product,
    Review,
    SupportTicket,
    User,
)
from app.schemas.schemas import (
    AdminCountsOut,
    AdminStatusOut,
    AuditLogOut,
    NotificationOut,
    RateStatusOut,
)
from app.services import audit, rates

router = APIRouter(prefix="/admin", tags=["admin-ops"], dependencies=[Depends(require_admin)])


@router.get("/notifications", response_model=list[NotificationOut])
async def list_notifications(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, le=500),
    session: AsyncSession = Depends(get_session),
) -> list[NotificationOut]:
    stmt = select(Notification).order_by(Notification.created_at.desc()).limit(limit)
    if status_filter:
        stmt = stmt.where(Notification.status == status_filter)
    rows = (await session.execute(stmt)).scalars().all()
    return [NotificationOut.model_validate(row) for row in rows]


@router.post("/notifications/{notification_id}/retry", response_model=NotificationOut)
async def retry_notification(
    notification_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> NotificationOut:
    notification = await session.get(Notification, notification_id)
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="اعلان پیدا نشد")
    notification.status = "pending"
    notification.sent_at = None
    audit.log(session, admin.id, "notification_retry", entity="notification", entity_id=notification.id)
    await session.commit()
    return NotificationOut.model_validate(notification)


@router.get("/audit-logs", response_model=list[AuditLogOut])
async def list_audit_logs(
    limit: int = Query(default=100, le=500),
    session: AsyncSession = Depends(get_session),
) -> list[AuditLogOut]:
    rows = (await session.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit))).scalars().all()
    return [AuditLogOut.model_validate(row) for row in rows]


@router.get("/status", response_model=AdminStatusOut)
async def admin_status(session: AsyncSession = Depends(get_session)) -> AdminStatusOut:
    settings = get_settings()
    info = await rates.get_rate()
    counts = AdminCountsOut(
        products=int(await session.scalar(select(func.count()).select_from(Product)) or 0),
        plans=int(await session.scalar(select(func.count()).select_from(Plan)) or 0),
        posts=int(await session.scalar(select(func.count()).select_from(Post)) or 0),
        reviews=int(await session.scalar(select(func.count()).select_from(Review)) or 0),
        users=int(await session.scalar(select(func.count()).select_from(User)) or 0),
        orders=int(await session.scalar(select(func.count()).select_from(Order)) or 0),
        open_tickets=int(
            await session.scalar(
                select(func.count()).select_from(SupportTicket).where(SupportTicket.status != "closed")
            )
            or 0
        ),
    )
    return AdminStatusOut(
        environment=settings.environment,
        email_enabled=settings.email_enabled,
        telegram_enabled=bool(settings.telegram_bot_token),
        mock_payments=settings.mock_payments,
        rate=RateStatusOut(
            usd_toman=info.usd_toman, source=info.source, stale=info.stale, updated_at=info.updated_at
        ),
        counts=counts,
    )
