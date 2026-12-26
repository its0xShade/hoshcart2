from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.deps import require_admin
from app.models import Review, User
from app.schemas.schemas import ReviewOut
from app.services import audit
from app.services import reviews as review_service

router = APIRouter(prefix="/admin/reviews", tags=["admin-reviews"], dependencies=[Depends(require_admin)])


async def _review(session: AsyncSession, review_id: str) -> Review:
    review = await session.scalar(select(Review).where(Review.id == review_id))
    if review is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="نظر پیدا نشد")
    return review


@router.get("", response_model=list[ReviewOut])
async def admin_list_reviews(
    status_filter: str | None = Query(default=None, alias="status"),
    session: AsyncSession = Depends(get_session),
) -> list[ReviewOut]:
    stmt = select(Review).order_by(Review.created_at.desc())
    if status_filter:
        stmt = stmt.where(Review.status == status_filter)
    rows = (await session.execute(stmt)).scalars().all()
    return [review_service.serialize_review(review) for review in rows]


@router.post("/{review_id}/approve", response_model=ReviewOut)
async def admin_approve_review(
    review_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> ReviewOut:
    review = await _review(session, review_id)
    review.status = review_service.PUBLISHED
    audit.log(session, admin.id, "review_approve", entity="review", entity_id=review.id)
    await session.commit()
    return review_service.serialize_review(review)


@router.post("/{review_id}/hide", response_model=ReviewOut)
async def admin_hide_review(
    review_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> ReviewOut:
    review = await _review(session, review_id)
    review.status = review_service.HIDDEN
    audit.log(session, admin.id, "review_hide", entity="review", entity_id=review.id)
    await session.commit()
    return review_service.serialize_review(review)


@router.delete("/{review_id}")
async def admin_delete_review(
    review_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    review = await _review(session, review_id)
    audit.log(session, admin.id, "review_delete", entity="review", entity_id=review.id)
    await session.delete(review)
    await session.commit()
    return {"ok": True}
