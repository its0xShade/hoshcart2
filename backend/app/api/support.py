from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache
from app.core.db import get_session
from app.core.deps import get_current_user
from app.models import SupportMessage, SupportTicket, User
from app.schemas.schemas import SupportChatIn, SupportChatOut, SupportMessageOut, SupportTicketOut
from app.services import support as support_service

router = APIRouter(prefix="/support", tags=["support"])


@router.post("/chat", response_model=SupportChatOut)
async def support_chat(
    payload: SupportChatIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> SupportChatOut:
    count = await cache.incr(f"support:rate:{user.id}", ttl=60)
    if count > 20:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="تعداد پیام‌ها زیاد است؛ کمی صبر کنید")
    result = await support_service.chat(session, user, payload.message, payload.ticket_id)
    return SupportChatOut(**result)


@router.get("/tickets", response_model=list[SupportTicketOut])
async def my_tickets(
    user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> list[SupportTicketOut]:
    rows = (
        await session.execute(
            select(SupportTicket).where(SupportTicket.user_id == user.id).order_by(SupportTicket.updated_at.desc())
        )
    ).scalars().all()
    return [SupportTicketOut.model_validate(t) for t in rows]


@router.get("/tickets/{ticket_id}", response_model=list[SupportMessageOut])
async def ticket_messages(
    ticket_id: str, user: User = Depends(get_current_user), session: AsyncSession = Depends(get_session)
) -> list[SupportMessageOut]:
    ticket = await session.get(SupportTicket, ticket_id)
    if ticket is None or ticket.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="گفتگو پیدا نشد")
    rows = (
        await session.execute(
            select(SupportMessage).where(SupportMessage.ticket_id == ticket_id).order_by(SupportMessage.created_at)
        )
    ).scalars().all()
    return [SupportMessageOut.model_validate(m) for m in rows]
