from __future__ import annotations

import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Plan, PromoCode, User


class PromoError(Exception):
    pass


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value if value.tzinfo else value.replace(tzinfo=UTC)


async def validate_promo(
    session: AsyncSession,
    code: str,
    plan: Plan,
) -> tuple[PromoCode, int, int]:
    """Validate a promo code against a plan. Returns (promo, discount_irr, final_price_irr)."""
    normalized = code.strip().upper()
    if not normalized:
        raise PromoError("کد تخفیف نامعتبر است")
    promo = await session.scalar(select(PromoCode).where(PromoCode.code == normalized))
    if promo is None or not promo.is_active:
        raise PromoError("کد تخفیف پیدا نشد یا غیرفعال است")
    now = datetime.now(UTC)
    expires = _as_utc(promo.expires_at)
    if expires is not None and expires < now:
        raise PromoError("مهلت استفاده از این کد تخفیف به پایان رسیده است")
    if promo.max_uses is not None and promo.used_count >= promo.max_uses:
        raise PromoError("ظرفیت استفاده از این کد تخفیف تکمیل شده است")
    if promo.product_id is not None and promo.product_id != plan.product_id:
        raise PromoError("این کد تخفیف برای این محصول معتبر نیست")

    base_price = int(plan.price_irr)
    if promo.kind == "percent":
        pct = max(0, min(100, promo.value))
        discount = (base_price * pct) // 100
    else:
        discount = max(0, min(base_price, promo.value))

    final_price = max(0, base_price - discount)
    return promo, discount, final_price


async def consume_promo(session: AsyncSession, promo_id: str) -> None:
    await session.execute(
        update(PromoCode)
        .where(PromoCode.id == promo_id)
        .values(used_count=PromoCode.used_count + 1)
    )


async def issue_welcome_promo(session: AsyncSession, user: User) -> str | None:
    """Create a personal single-use welcome promo code for a newly registered user."""
    settings = get_settings()
    if not settings.welcome_promo_enabled or settings.welcome_promo_percent <= 0:
        return None
    for _ in range(5):
        code = f"WELCOME-{secrets.token_hex(3).upper()}"
        exists = await session.scalar(select(PromoCode.id).where(PromoCode.code == code))
        if exists is None:
            promo = PromoCode(
                code=code,
                kind="percent",
                value=min(100, settings.welcome_promo_percent),
                max_uses=1,
                expires_at=datetime.now(UTC) + timedelta(days=settings.welcome_promo_days),
                is_active=True,
            )
            session.add(promo)
            await session.flush()
            return code
    return None
