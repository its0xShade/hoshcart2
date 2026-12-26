from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.models import Product
from app.schemas.schemas import PlanOut, ProductOut
from app.services import inventory

router = APIRouter(prefix="/products", tags=["catalog"])


async def _serialize(session: AsyncSession, products: list[Product]) -> list[ProductOut]:
    plan_ids = [plan.id for product in products for plan in product.plans]
    counts = await inventory.available_counts(session, plan_ids)
    result: list[ProductOut] = []
    for product in products:
        plans = [
            PlanOut(
                id=plan.id,
                name=plan.name,
                duration_days=plan.duration_days,
                price_irr=plan.price_irr,
                price_usdt=plan.price_usdt,
                compare_at_price_irr=plan.compare_at_price_irr,
                is_active=plan.is_active,
                stock=counts.get(plan.id, 0),
            )
            for plan in product.plans
            if plan.is_active
        ]
        active_plans = [p for p in plans if p.stock > 0] or plans
        result.append(
            ProductOut(
                id=product.id,
                slug=product.slug,
                name=product.name,
                brand=product.brand,
                tagline=product.tagline,
                description=product.description,
                features=list(product.features or []),
                accent=product.accent,
                sort_order=product.sort_order,
                is_active=product.is_active,
                plans=plans,
                stock=sum(p.stock for p in plans),
                min_price_irr=min((p.price_irr for p in active_plans), default=0),
            )
        )
    return result


@router.get("", response_model=list[ProductOut])
async def list_products(session: AsyncSession = Depends(get_session)) -> list[ProductOut]:
    products = (
        await session.execute(
            select(Product).where(Product.is_active.is_(True)).order_by(Product.sort_order, Product.created_at)
        )
    ).scalars().all()
    return await _serialize(session, list(products))


@router.get("/{slug}", response_model=ProductOut)
async def get_product(slug: str, session: AsyncSession = Depends(get_session)) -> ProductOut:
    product = await session.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="محصول پیدا نشد")
    return (await _serialize(session, [product]))[0]
