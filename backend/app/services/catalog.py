from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Product
from app.schemas.schemas import PlanOut, ProductOut
from app.services import inventory, reviews


async def serialize_products(session: AsyncSession, products: list[Product]) -> list[ProductOut]:
    plan_ids = [plan.id for product in products for plan in product.plans]
    counts = await inventory.available_counts(session, plan_ids)
    ratings = await reviews.rating_map(session, [product.id for product in products])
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
                rating_average=ratings.get(product.id, (0, 0))[0],
                rating_count=ratings.get(product.id, (0, 0))[1],
            )
        )
    return result
