from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.deps import get_current_user, get_optional_user
from app.models import Product, User
from app.schemas.schemas import ProductReviewsOut, ReviewIn, ReviewOut
from app.services import reviews as review_service

router = APIRouter(prefix="/products/{slug}/reviews", tags=["reviews"])


async def _product(session: AsyncSession, slug: str) -> Product:
    product = await session.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    return product


@router.get("", response_model=ProductReviewsOut)
async def get_reviews(
    slug: str,
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
    user: User | None = Depends(get_optional_user),
) -> ProductReviewsOut:
    product = await _product(session, slug)
    items = await review_service.list_published(session, product.id, limit=limit, offset=offset)
    my_review = await review_service.get_my_review(session, user.id, product.id) if user else None
    return ProductReviewsOut(
        summary=await review_service.summary(session, product.id),
        items=[review_service.serialize_review(item, product=product) for item in items],
        can_review=user is not None,
        my_review=review_service.serialize_review(my_review, product=product, user=user) if my_review else None,
    )


@router.post("", response_model=ReviewOut)
async def submit_review(
    slug: str,
    payload: ReviewIn,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ReviewOut:
    product = await _product(session, slug)
    review = await review_service.upsert_review(session, user, product, payload)
    return review_service.serialize_review(review, product=product, user=user)


@router.delete("/mine")
async def delete_my_review(
    slug: str,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> dict:
    product = await _product(session, slug)
    review = await review_service.get_my_review(session, user.id, product.id)
    if review is not None:
        await session.delete(review)
        await session.commit()
    return {"ok": True}
