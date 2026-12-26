from __future__ import annotations

from fastapi import APIRouter, Response

from app.schemas.schemas import RateOut
from app.services import rates as rate_service

router = APIRouter(prefix="/rates", tags=["rates"])


@router.get("", response_model=RateOut)
async def get_rate(response: Response) -> RateOut:
    info = await rate_service.get_rate()
    response.headers["Cache-Control"] = "public, max-age=60"
    return RateOut(usd_toman=info.usd_toman, source=info.source, updated_at=info.updated_at, stale=info.stale)
