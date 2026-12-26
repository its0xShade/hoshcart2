from __future__ import annotations

import math
import re
from datetime import UTC, datetime

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Post, PostCategory

_WORD_RE = re.compile(r"[\w\u0600-\u06FF]+", re.UNICODE)


def slugify(value: str) -> str:
    value = value.strip().lower()
    value = re.sub(r"[^\w\u0600-\u06FF\s-]", "", value)
    value = re.sub(r"[\s_]+", "-", value)
    value = re.sub(r"-+", "-", value).strip("-")
    return value[:150] or "post"


def reading_minutes(content_md: str) -> int:
    words = len(_WORD_RE.findall(content_md or ""))
    return max(1, math.ceil(words / 200))


async def unique_slug(session: AsyncSession, base: str, exclude_id: str | None = None) -> str:
    slug = slugify(base)
    candidate = slug
    counter = 2
    while True:
        stmt = select(Post.id).where(Post.slug == candidate)
        if exclude_id:
            stmt = stmt.where(Post.id != exclude_id)
        exists = await session.scalar(stmt)
        if not exists:
            return candidate
        candidate = f"{slug}-{counter}"
        counter += 1


async def list_posts(
    session: AsyncSession,
    *,
    category_slug: str | None = None,
    query: str | None = None,
    limit: int = 12,
    offset: int = 0,
    include_drafts: bool = False,
) -> tuple[list[Post], int]:
    stmt = select(Post)
    count_stmt = select(func.count()).select_from(Post)
    conditions = []
    if not include_drafts:
        conditions.append(Post.status == "published")
        conditions.append(or_(Post.published_at.is_(None), Post.published_at <= datetime.now(UTC)))
    if category_slug:
        conditions.append(Post.category.has(PostCategory.slug == category_slug))
    if query:
        like = f"%{query.strip()}%"
        conditions.append(or_(Post.title.ilike(like), Post.excerpt.ilike(like), Post.content_md.ilike(like)))
    for condition in conditions:
        stmt = stmt.where(condition)
        count_stmt = count_stmt.where(condition)
    total = int(await session.scalar(count_stmt) or 0)
    stmt = stmt.order_by(Post.published_at.desc().nullslast(), Post.created_at.desc()).limit(limit).offset(offset)
    rows = (await session.execute(stmt)).scalars().all()
    return list(rows), total


async def get_post(session: AsyncSession, slug: str, *, include_drafts: bool = False) -> Post | None:
    stmt = select(Post).where(Post.slug == slug)
    if not include_drafts:
        stmt = stmt.where(Post.status == "published")
    return await session.scalar(stmt)


async def related_posts(session: AsyncSession, post: Post, limit: int = 3) -> list[Post]:
    base = select(Post).where(Post.status == "published", Post.id != post.id)
    if post.category_id:
        same = await session.scalar(
            select(func.count())
            .select_from(Post)
            .where(Post.status == "published", Post.category_id == post.category_id, Post.id != post.id)
        )
        if same:
            base = base.where(Post.category_id == post.category_id)
    stmt = base.order_by(Post.published_at.desc().nullslast()).limit(limit)
    return list((await session.execute(stmt)).scalars().all())


async def list_categories(session: AsyncSession) -> list[dict]:
    rows = (await session.execute(select(PostCategory).order_by(PostCategory.sort_order, PostCategory.name))).scalars().all()
    counts = dict(
        (
            await session.execute(
                select(Post.category_id, func.count()).where(Post.status == "published").group_by(Post.category_id)
            )
        ).all()
    )
    return [
        {
            "id": c.id,
            "slug": c.slug,
            "name": c.name,
            "description": c.description,
            "post_count": int(counts.get(c.id, 0)),
        }
        for c in rows
    ]
