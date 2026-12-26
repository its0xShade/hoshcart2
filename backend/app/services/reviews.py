from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Order, Plan, Product, Review, User
from app.schemas.schemas import ReviewIn, ReviewOut, ReviewSummaryOut

PUBLISHED = "published"
HIDDEN = "hidden"


def serialize_review(review: Review, *, product: Product | None = None, user: User | None = None) -> ReviewOut:
    prod = product or review.product
    usr = user or review.user
    name = ((usr.first_name or "").strip() if usr else "") or "کاربر هوش کارت"
    return ReviewOut(
        id=review.id,
        product_id=review.product_id,
        product_name=prod.name if prod else "",
        product_slug=prod.slug if prod else "",
        user_name=name,
        rating=review.rating,
        title=review.title,
        body=review.body,
        is_verified=review.is_verified,
        status=review.status,
        created_at=review.created_at,
    )


async def rating_map(session: AsyncSession, product_ids: list[str]) -> dict[str, tuple[float, int]]:
    if not product_ids:
        return {}
    rows = (
        await session.execute(
            select(Review.product_id, func.avg(Review.rating), func.count(Review.id))
            .where(Review.product_id.in_(product_ids), Review.status == PUBLISHED)
            .group_by(Review.product_id)
        )
    ).all()
    return {product_id: (round(float(avg or 0), 1), int(count or 0)) for product_id, avg, count in rows}


async def summary(session: AsyncSession, product_id: str) -> ReviewSummaryOut:
    rows = (
        await session.execute(
            select(Review.rating, func.count(Review.id))
            .where(Review.product_id == product_id, Review.status == PUBLISHED)
            .group_by(Review.rating)
        )
    ).all()
    distribution = {str(star): 0 for star in range(1, 6)}
    total = 0
    weighted = 0
    for rating, count in rows:
        amount = int(count or 0)
        distribution[str(int(rating))] = amount
        total += amount
        weighted += int(rating) * amount
    average = round(weighted / total, 1) if total else 0
    return ReviewSummaryOut(average=average, count=total, distribution=distribution)


async def list_published(session: AsyncSession, product_id: str, *, limit: int = 20, offset: int = 0) -> list[Review]:
    rows = (
        await session.execute(
            select(Review)
            .where(Review.product_id == product_id, Review.status == PUBLISHED)
            .order_by(Review.is_verified.desc(), Review.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
    ).scalars().all()
    return list(rows)


async def get_my_review(session: AsyncSession, user_id: str, product_id: str) -> Review | None:
    return await session.scalar(select(Review).where(Review.user_id == user_id, Review.product_id == product_id))


async def verified_order_id(session: AsyncSession, user_id: str, product_id: str) -> str | None:
    return await session.scalar(
        select(Order.id)
        .join(Plan, Plan.id == Order.plan_id)
        .where(
            Order.user_id == user_id,
            Plan.product_id == product_id,
            Order.status.in_(("paid", "delivered")),
        )
        .order_by(Order.created_at.desc())
        .limit(1)
    )


async def upsert_review(session: AsyncSession, user: User, product: Product, payload: ReviewIn) -> Review:
    review = await get_my_review(session, user.id, product.id)
    order_id = await verified_order_id(session, user.id, product.id)
    if review is None:
        review = Review(
            product_id=product.id,
            user_id=user.id,
            order_id=order_id,
            rating=payload.rating,
            title=payload.title.strip(),
            body=payload.body.strip(),
            is_verified=order_id is not None,
            status=PUBLISHED,
        )
        session.add(review)
    else:
        review.rating = payload.rating
        review.title = payload.title.strip()
        review.body = payload.body.strip()
        review.order_id = order_id
        review.is_verified = order_id is not None
        review.status = PUBLISHED
    await session.commit()
    refreshed = await session.scalar(select(Review).where(Review.id == review.id))
    return refreshed or review
