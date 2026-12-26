from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.deps import require_admin
from app.models import SupportMessage, SupportTicket, User
from app.schemas.schemas import AdminTicketDetailOut, AdminTicketOut, SupportMessageOut, TicketReplyIn
from app.services import audit, notifications

router = APIRouter(prefix="/admin/tickets", tags=["admin-support"], dependencies=[Depends(require_admin)])


async def _ticket_out(session: AsyncSession, ticket: SupportTicket) -> AdminTicketOut:
    user = await session.get(User, ticket.user_id)
    count = await session.scalar(
        select(func.count()).select_from(SupportMessage).where(SupportMessage.ticket_id == ticket.id)
    )
    last = await session.scalar(
        select(SupportMessage)
        .where(SupportMessage.ticket_id == ticket.id)
        .order_by(SupportMessage.created_at.desc())
        .limit(1)
    )
    return AdminTicketOut(
        id=ticket.id,
        subject=ticket.subject,
        status=ticket.status,
        user_id=ticket.user_id,
        user_email=user.email if user else None,
        user_name=user.first_name if user else None,
        message_count=int(count or 0),
        last_message=(last.content[:140] if last else ""),
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


async def _detail(session: AsyncSession, ticket: SupportTicket) -> AdminTicketDetailOut:
    messages = (
        await session.execute(
            select(SupportMessage).where(SupportMessage.ticket_id == ticket.id).order_by(SupportMessage.created_at)
        )
    ).scalars().all()
    return AdminTicketDetailOut(
        ticket=await _ticket_out(session, ticket),
        messages=[SupportMessageOut.model_validate(message) for message in messages],
    )


@router.get("", response_model=list[AdminTicketOut])
async def list_tickets(
    status_filter: str | None = Query(default=None, alias="status"),
    session: AsyncSession = Depends(get_session),
) -> list[AdminTicketOut]:
    stmt = select(SupportTicket).order_by(SupportTicket.updated_at.desc()).limit(200)
    if status_filter:
        stmt = stmt.where(SupportTicket.status == status_filter)
    rows = (await session.execute(stmt)).scalars().all()
    return [await _ticket_out(session, ticket) for ticket in rows]


@router.get("/{ticket_id}", response_model=AdminTicketDetailOut)
async def get_ticket(ticket_id: str, session: AsyncSession = Depends(get_session)) -> AdminTicketDetailOut:
    ticket = await session.get(SupportTicket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="گفتگو پیدا نشد")
    return await _detail(session, ticket)


@router.post("/{ticket_id}/reply", response_model=AdminTicketDetailOut)
async def reply_ticket(
    ticket_id: str,
    payload: TicketReplyIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> AdminTicketDetailOut:
    ticket = await session.get(SupportTicket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="گفتگو پیدا نشد")
    message = payload.message.strip()
    session.add(SupportMessage(ticket_id=ticket.id, role="admin", content=message))
    ticket.status = "answered"
    ticket.updated_at = datetime.now(UTC)
    user = await session.get(User, ticket.user_id)
    notifications.enqueue(
        session,
        "support_reply",
        {"ticket_id": ticket.id, "subject": ticket.subject, "message": message[:500]},
        user_id=ticket.user_id,
        email=user.email if user else None,
    )
    audit.log(session, admin.id, "ticket_reply", entity="support_ticket", entity_id=ticket.id)
    await session.commit()
    return await _detail(session, ticket)


@router.post("/{ticket_id}/close", response_model=AdminTicketOut)
async def close_ticket(
    ticket_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> AdminTicketOut:
    ticket = await session.get(SupportTicket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="گفتگو پیدا نشد")
    ticket.status = "closed"
    ticket.updated_at = datetime.now(UTC)
    audit.log(session, admin.id, "ticket_close", entity="support_ticket", entity_id=ticket.id)
    await session.commit()
    return await _ticket_out(session, ticket)
