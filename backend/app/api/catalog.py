from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.models import Product
from app.schemas.schemas import LandingOut, ProductOut
from app.services import blog as blog_service
from app.services.catalog import serialize_products
from app.services.compare import build_landing

router = APIRouter(prefix="/products", tags=["catalog"])


async def _active_products(session: AsyncSession) -> list[Product]:
    return list(
        (
            await session.execute(
                select(Product).where(Product.is_active.is_(True)).order_by(Product.sort_order, Product.created_at)
            )
        )
        .scalars()
        .all()
    )


@router.get("", response_model=list[ProductOut])
async def list_products(session: AsyncSession = Depends(get_session)) -> list[ProductOut]:
    return await serialize_products(session, await _active_products(session))


@router.get("/{slug}", response_model=ProductOut)
async def get_product(slug: str, session: AsyncSession = Depends(get_session)) -> ProductOut:
    product = await session.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    return (await serialize_products(session, [product]))[0]


@router.get("/{slug}/landing", response_model=LandingOut)
async def get_product_landing(slug: str, session: AsyncSession = Depends(get_session)) -> LandingOut:
    products = await _active_products(session)
    products_out = await serialize_products(session, products)
    product_out = next((p for p in products_out if p.slug == slug), None)
    if product_out is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    posts, _ = await blog_service.list_posts(session, limit=50)
    return build_landing(product_out, products_out, posts)
