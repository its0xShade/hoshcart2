from __future__ import annotations

import re
import time
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx

from app.core.config import get_settings

TGJU_DOLLAR_URL = "https://www.tgju.org/profile/price_dollar_rl"
DEFAULT_RATE_URL = "https://api.nobitex.ir/v2/orderbook/USDTIRT"
FALLBACK_RATE_URL = "https://open.er-api.com/v6/latest/USD"

_TGJU_PRICE_RE = re.compile(r'info\.last_trade\.PDrCotVal[^>]*>\s*([0-9,]+)\s*<')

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


def _parse_tgju_html(html: str) -> int | None:
    """Parse TGJU price_dollar_rl HTML (value is in Rial; convert to Toman)."""
    match = _TGJU_PRICE_RE.search(html)
    if not match:
        return None
    raw = match.group(1).replace(",", "").strip()
    try:
        rial = int(raw)
    except ValueError:
        return None
    toman = rial // 10
    return toman if toman > 0 else None


async def fetch_live_rate(url: str) -> int | None:
    try:
        is_tgju = "tgju.org" in url
        headers = {
            "Accept": "text/html,application/xhtml+xml" if is_tgju else "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        }
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
            response = await client.get(url, headers=headers)
            if response.status_code != 200:
                return None
            if is_tgju or "text/html" in (response.headers.get("content-type") or ""):
                return _parse_tgju_html(response.text)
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

    urls = (
        [settings.rate_api_url]
        if settings.rate_api_url
        else [TGJU_DOLLAR_URL, DEFAULT_RATE_URL, FALLBACK_RATE_URL]
    )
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
