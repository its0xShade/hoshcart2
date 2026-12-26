from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.deps import require_admin
from app.models import Post, PostCategory, User
from app.schemas.schemas import CategoryIn, PostCategoryOut, PostDetailOut, PostIn
from app.services import audit
from app.services import blog as blog_service

router = APIRouter(prefix="/admin", tags=["admin-blog"], dependencies=[Depends(require_admin)])


def _admin_post(post: Post) -> PostDetailOut:
    category = None
    if post.category is not None:
        category = PostCategoryOut(
            id=post.category.id,
            slug=post.category.slug,
            name=post.category.name,
            description=post.category.description,
        )
    return PostDetailOut(
        id=post.id,
        slug=post.slug,
        title=post.title,
        excerpt=post.excerpt,
        content_md=post.content_md,
        cover_url=post.cover_url,
        tags=list(post.tags or []),
        author_name=post.author_name,
        status=post.status,
        published_at=post.published_at,
        reading_minutes=post.reading_minutes,
        views=post.views,
        seo_title=post.seo_title,
        seo_description=post.seo_description,
        category=category,
    )


@router.get("/posts", response_model=list[PostDetailOut])
async def admin_list_posts(session: AsyncSession = Depends(get_session)) -> list[PostDetailOut]:
    rows = (await session.execute(select(Post).order_by(Post.created_at.desc()))).scalars().all()
    return [_admin_post(p) for p in rows]


@router.post("/posts", response_model=PostDetailOut, status_code=status.HTTP_201_CREATED)
async def admin_create_post(
    payload: PostIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> PostDetailOut:
    slug = await blog_service.unique_slug(session, payload.slug or payload.title)
    post = Post(
        slug=slug,
        title=payload.title,
        excerpt=payload.excerpt,
        content_md=payload.content_md,
        cover_url=payload.cover_url,
        category_id=payload.category_id,
        tags=payload.tags,
        author_name=payload.author_name,
        status=payload.status,
        published_at=payload.published_at or (datetime.now(UTC) if payload.status == "published" else None),
        reading_minutes=blog_service.reading_minutes(payload.content_md),
        seo_title=payload.seo_title,
        seo_description=payload.seo_description,
    )
    session.add(post)
    await session.flush()
    audit.log(session, admin.id, "post_create", entity="post", entity_id=post.id, meta={"slug": post.slug})
    await session.commit()
    await session.refresh(post)
    return _admin_post(post)


@router.put("/posts/{post_id}", response_model=PostDetailOut)
async def admin_update_post(
    post_id: str,
    payload: PostIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> PostDetailOut:
    post = await session.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="مقاله پیدا نشد")
    if payload.slug and payload.slug != post.slug:
        post.slug = await blog_service.unique_slug(session, payload.slug, exclude_id=post.id)
    post.title = payload.title
    post.excerpt = payload.excerpt
    post.content_md = payload.content_md
    post.cover_url = payload.cover_url
    post.category_id = payload.category_id
    post.tags = payload.tags
    post.author_name = payload.author_name
    post.status = payload.status
    post.seo_title = payload.seo_title
    post.seo_description = payload.seo_description
    post.reading_minutes = blog_service.reading_minutes(payload.content_md)
    if payload.published_at is not None:
        post.published_at = payload.published_at
    elif payload.status == "published" and post.published_at is None:
        post.published_at = datetime.now(UTC)
    audit.log(session, admin.id, "post_update", entity="post", entity_id=post.id, meta={"slug": post.slug})
    await session.commit()
    await session.refresh(post)
    return _admin_post(post)


@router.delete("/posts/{post_id}")
async def admin_delete_post(
    post_id: str,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> dict:
    post = await session.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="مقاله پیدا نشد")
    audit.log(session, admin.id, "post_delete", entity="post", entity_id=post.id, meta={"slug": post.slug})
    await session.delete(post)
    await session.commit()
    return {"ok": True}


@router.get("/categories", response_model=list[PostCategoryOut])
async def admin_list_categories(session: AsyncSession = Depends(get_session)) -> list[PostCategoryOut]:
    rows = (await session.execute(select(PostCategory).order_by(PostCategory.sort_order))).scalars().all()
    return [PostCategoryOut.model_validate(c) for c in rows]


@router.post("/categories", response_model=PostCategoryOut, status_code=status.HTTP_201_CREATED)
async def admin_create_category(
    payload: CategoryIn,
    session: AsyncSession = Depends(get_session),
    admin: User = Depends(require_admin),
) -> PostCategoryOut:
    existing = await session.scalar(select(PostCategory).where(PostCategory.slug == payload.slug))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="این اسلاگ دسته‌بندی قبلاً ثبت شده است")
    category = PostCategory(**payload.model_dump())
    session.add(category)
    await session.flush()
    audit.log(session, admin.id, "category_create", entity="post_category", entity_id=category.id, meta={"slug": category.slug})
    await session.commit()
    return PostCategoryOut.model_validate(category)
