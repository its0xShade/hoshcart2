from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.models import Product
from app.schemas.schemas import CompareDetailOut, CompareSummaryOut
from app.services.catalog import serialize_products
from app.services.compare import get_comparison, list_comparisons

router = APIRouter(prefix="/compare", tags=["compare"])


async def _products(session: AsyncSession):
    rows = (
        await session.execute(
            select(Product).where(Product.is_active.is_(True)).order_by(Product.sort_order, Product.created_at)
        )
    ).scalars().all()
    return await serialize_products(session, list(rows))


@router.get("", response_model=list[CompareSummaryOut])
async def list_compare(session: AsyncSession = Depends(get_session)) -> list[CompareSummaryOut]:
    return list_comparisons(await _products(session))


@router.get("/{slug}", response_model=CompareDetailOut)
async def get_compare(slug: str, session: AsyncSession = Depends(get_session)) -> CompareDetailOut:
    detail = get_comparison(await _products(session), slug)
    if detail is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="صفحه مقایسه پیدا نشد")
    return detail
