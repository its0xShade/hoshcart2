from __future__ import annotations

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User, WalletTransaction


class InsufficientBalance(Exception):
    pass


async def credit(
    session: AsyncSession,
    user: User,
    amount: int,
    *,
    kind: str,
    reference: str | None = None,
    description: str = "",
) -> WalletTransaction:
    if amount <= 0:
        raise ValueError("Credit amount must be positive")
    user.wallet_balance = (user.wallet_balance or 0) + amount
    tx = WalletTransaction(user_id=user.id, amount=amount, kind=kind, reference=reference, description=description)
    session.add(tx)
    return tx


async def debit(
    session: AsyncSession,
    user: User,
    amount: int,
    *,
    kind: str,
    reference: str | None = None,
    description: str = "",
) -> WalletTransaction:
    if amount <= 0:
        raise ValueError("Debit amount must be positive")
    result = await session.execute(
        update(User)
        .where(User.id == user.id, User.wallet_balance >= amount)
        .values(wallet_balance=User.wallet_balance - amount)
    )
    if result.rowcount != 1:
        raise InsufficientBalance()
    await session.refresh(user, attribute_names=["wallet_balance"])
    tx = WalletTransaction(user_id=user.id, amount=-amount, kind=kind, reference=reference, description=description)
    session.add(tx)
    return tx


async def list_transactions(session: AsyncSession, user_id: str, limit: int = 50) -> list[WalletTransaction]:
    result = await session.execute(
        select(WalletTransaction)
        .where(WalletTransaction.user_id == user_id)
        .order_by(WalletTransaction.created_at.desc())
        .limit(limit)
    )
    return list(result.scalars().all())
