from __future__ import annotations

import time
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx

from app.core.config import get_settings

DEFAULT_RATE_URL = "https://api.nobitex.ir/v2/orderbook/USDTIRT"
FALLBACK_RATE_URL = "https://open.er-api.com/v6/latest/USD"

_cache: dict[str, object] = {"rate": None, "source": "", "updated_at": None, "expires_at": 0.0}


@dataclass
class RateInfo:
    usd_toman: int
    source: str
    updated_at: datetime
    stale: bool = False


def _parse_rate(payload: object) -> int | None:
    if not isinstance(payload, dict):
        return None
    for key in ("lastTradePrice", "last_price", "price"):
        value = payload.get(key)
        if value is not None:
            try:
                rate = int(float(value))
            except (TypeError, ValueError):
                continue
            if rate > 0:
                return rate
    rates = payload.get("rates")
    if isinstance(rates, dict):
        if rates.get("IRT"):
            try:
                return int(float(rates["IRT"]))
            except (TypeError, ValueError):
                return None
        if rates.get("IRR"):
            try:
                return int(float(rates["IRR"]) / 10)
            except (TypeError, ValueError):
                return None
    return None


async def fetch_live_rate(url: str) -> int | None:
    try:
        async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as client:
            response = await client.get(url, headers={"Accept": "application/json", "User-Agent": "HooshCard/1.0"})
            if response.status_code != 200:
                return None
            return _parse_rate(response.json())
    except Exception:
        return None


async def get_rate(*, force: bool = False) -> RateInfo:
    settings = get_settings()
    now = time.monotonic()
    cached_rate = _cache.get("rate")
    cached_updated = _cache.get("updated_at")
    if not force and cached_rate and now < float(_cache.get("expires_at") or 0):
        return RateInfo(
            usd_toman=int(cached_rate),
            source=str(_cache.get("source") or "cache"),
            updated_at=cached_updated if isinstance(cached_updated, datetime) else datetime.now(UTC),
            stale=False,
        )

    manual = max(1, int(settings.usd_toman_rate))
    if settings.rate_source.lower() == "manual":
        return RateInfo(usd_toman=manual, source="manual", updated_at=datetime.now(UTC))

    urls = [settings.rate_api_url] if settings.rate_api_url else [DEFAULT_RATE_URL, FALLBACK_RATE_URL]
    for url in urls:
        rate = await fetch_live_rate(url)
        if rate and rate > 0:
            updated = datetime.now(UTC)
            _cache.update(
                {
                    "rate": rate,
                    "source": "live",
                    "updated_at": updated,
                    "expires_at": now + max(30, settings.rate_cache_ttl_seconds),
                }
            )
            return RateInfo(usd_toman=rate, source="live", updated_at=updated)

    if cached_rate:
        return RateInfo(
            usd_toman=int(cached_rate),
            source="cache",
            updated_at=cached_updated if isinstance(cached_updated, datetime) else datetime.now(UTC),
            stale=True,
        )
    return RateInfo(usd_toman=manual, source="manual", updated_at=datetime.now(UTC), stale=True)


def reset_cache() -> None:
    _cache.update({"rate": None, "source": "", "updated_at": None, "expires_at": 0.0})


def irr_to_usd(irr: int, usd_toman: int) -> float:
    if usd_toman <= 0:
        return 0.0
    return round((irr / 10) / usd_toman, 2)
