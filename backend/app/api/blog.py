from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.models import Post, PostCategory
from app.schemas.schemas import PostCategoryOut, PostDetailOut, PostListOut, PostOut
from app.services import blog as blog_service

router = APIRouter(prefix="/blog", tags=["blog"])


def _post_out(post: Post, *, detail: bool = False) -> PostOut:
    category = None
    if post.category is not None:
        category = PostCategoryOut(
            id=post.category.id, slug=post.category.slug, name=post.category.name, description=post.category.description
        )
    data = {
        "id": post.id,
        "slug": post.slug,
        "title": post.title,
        "excerpt": post.excerpt,
        "cover_url": post.cover_url,
        "tags": list(post.tags or []),
        "author_name": post.author_name,
        "status": post.status,
        "published_at": post.published_at,
        "reading_minutes": post.reading_minutes,
        "views": post.views,
        "seo_title": post.seo_title,
        "seo_description": post.seo_description,
        "category": category,
    }
    if detail:
        return PostDetailOut(**data, content_md=post.content_md)
    return PostOut(**data)


@router.get("/posts", response_model=PostListOut)
async def list_posts(
    category: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=12, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
) -> PostListOut:
    posts, total = await blog_service.list_posts(session, category_slug=category, query=q, limit=limit, offset=offset)
    return PostListOut(items=[_post_out(p) for p in posts], total=total)


@router.get("/posts/{slug}", response_model=PostDetailOut)
async def get_post(
    slug: str,
    track: bool = Query(default=False),
    session: AsyncSession = Depends(get_session),
) -> PostDetailOut:
    post = await blog_service.get_post(session, slug)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="مقاله پیدا نشد")
    if track:
        post.views = (post.views or 0) + 1
        await session.commit()
    return _post_out(post, detail=True)  # type: ignore[return-value]


@router.get("/posts/{slug}/related", response_model=list[PostOut])
async def get_related(slug: str, session: AsyncSession = Depends(get_session)) -> list[PostOut]:
    post = await blog_service.get_post(session, slug)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="مقاله پیدا نشد")
    related = await blog_service.related_posts(session, post)
    return [_post_out(p) for p in related]


@router.get("/categories", response_model=list[PostCategoryOut])
async def list_categories(session: AsyncSession = Depends(get_session)) -> list[PostCategoryOut]:
    return [PostCategoryOut(**c) for c in await blog_service.list_categories(session)]


@router.get("/categories/{slug}", response_model=PostCategoryOut)
async def get_category(slug: str, session: AsyncSession = Depends(get_session)) -> PostCategoryOut:
    category = await session.scalar(select(PostCategory).where(PostCategory.slug == slug))
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="دسته‌بندی پیدا نشد")
    return PostCategoryOut(id=category.id, slug=category.slug, name=category.name, description=category.description)
