from __future__ import annotations

import secrets

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Order, ReferralReward, User
from app.services import wallet

_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_referral_code() -> str:
    return "".join(secrets.choice(_ALPHABET) for _ in range(8))


async def unique_referral_code(session: AsyncSession) -> str:
    for _ in range(10):
        code = generate_referral_code()
        exists = await session.scalar(select(func.count()).select_from(User).where(User.referral_code == code))
        if not exists:
            return code
    raise RuntimeError("Could not generate a unique referral code")


async def apply_referral_code(session: AsyncSession, user: User, code: str | None) -> None:
    if not code or user.referred_by_id:
        return
    referrer = await session.scalar(select(User).where(User.referral_code == code.strip().upper()))
    if referrer is None or referrer.id == user.id:
        return
    user.referred_by_id = referrer.id


async def reward_referrer(session: AsyncSession, order: Order) -> ReferralReward | None:
    """Credit the referrer once, on the referred user's first paid order."""
    settings = get_settings()
    if settings.referral_reward_irr <= 0:
        return None
    user = await session.get(User, order.user_id)
    if user is None or not user.referred_by_id:
        return None
    paid_before = await session.scalar(
        select(func.count())
        .select_from(Order)
        .where(Order.user_id == user.id, Order.status.in_(["paid", "delivered"]), Order.id != order.id)
    )
    if paid_before:
        return None
    existing = await session.scalar(select(ReferralReward).where(ReferralReward.order_id == order.id))
    if existing:
        return None
    referrer = await session.get(User, user.referred_by_id)
    if referrer is None:
        return None
    reward = ReferralReward(
        referrer_id=referrer.id,
        referred_user_id=user.id,
        order_id=order.id,
        amount_irr=settings.referral_reward_irr,
        status="credited",
    )
    session.add(reward)
    await wallet.credit(
        session,
        referrer,
        settings.referral_reward_irr,
        kind="referral",
        reference=order.id,
        description="پاداش معرفی دوست",
    )
    return reward


async def referral_summary(session: AsyncSession, user: User) -> dict:
    settings = get_settings()
    invited = await session.scalar(select(func.count()).select_from(User).where(User.referred_by_id == user.id))
    total = await session.scalar(
        select(func.coalesce(func.sum(ReferralReward.amount_irr), 0)).where(ReferralReward.referrer_id == user.id)
    )
    rewards = (
        await session.execute(
            select(ReferralReward).where(ReferralReward.referrer_id == user.id).order_by(ReferralReward.created_at.desc()).limit(20)
        )
    ).scalars().all()
    return {
        "code": user.referral_code,
        "link": f"{settings.frontend_url}/?ref={user.referral_code}",
        "invited_count": int(invited or 0),
        "total_reward_irr": int(total or 0),
        "rewards": [
            {
                "id": r.id,
                "amount_irr": r.amount_irr,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in rewards
        ],
    }
