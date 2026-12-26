from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_session
from app.core.deps import get_current_user
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
    verify_telegram_init_data,
    verify_telegram_login,
)
from app.models import User
from app.schemas.schemas import (
    LinkTelegramIn,
    LoginIn,
    RegisterIn,
    TelegramBotAuthIn,
    TelegramLoginIn,
    TelegramMiniAppIn,
    TokenOut,
    UserOut,
)
from app.services import referral

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_response(user: User) -> TokenOut:
    return TokenOut(access_token=create_access_token(user.id, is_admin=user.is_admin), user=UserOut.model_validate(user))


async def _get_or_create_telegram_user(
    session: AsyncSession,
    *,
    telegram_id: int,
    username: str | None,
    first_name: str | None,
    referral_code: str | None = None,
) -> User:
    user = await session.scalar(select(User).where(User.telegram_id == telegram_id))
    if user is not None:
        if username and user.telegram_username != username:
            user.telegram_username = username
        if first_name and not user.first_name:
            user.first_name = first_name
        await session.commit()
        return user
    user = User(
        telegram_id=telegram_id,
        telegram_username=username,
        first_name=first_name,
        referral_code=await referral.unique_referral_code(session),
    )
    session.add(user)
    await session.flush()
    await referral.apply_referral_code(session, user, referral_code)
    await session.commit()
    return user


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterIn, session: AsyncSession = Depends(get_session)) -> TokenOut:
    email = payload.email.lower().strip()
    existing = await session.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="این ایمیل قبلاً ثبت شده است")
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        first_name=payload.first_name,
        referral_code=await referral.unique_referral_code(session),
    )
    session.add(user)
    await session.flush()
    await referral.apply_referral_code(session, user, payload.referral_code)
    await session.commit()
    return _token_response(user)


@router.post("/login", response_model=TokenOut)
async def login(payload: LoginIn, session: AsyncSession = Depends(get_session)) -> TokenOut:
    email = payload.email.lower().strip()
    user = await session.scalar(select(User).where(User.email == email))
    if user is None or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="ایمیل یا رمز عبور اشتباه است")
    return _token_response(user)


@router.post("/telegram", response_model=TokenOut)
async def telegram_login(payload: TelegramLoginIn, session: AsyncSession = Depends(get_session)) -> TokenOut:
    settings = get_settings()
    data = payload.model_dump(exclude={"referral_code"}, exclude_none=True)
    if not verify_telegram_login(data, settings.telegram_bot_token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="اطلاعات ورود تلگرام معتبر نیست")
    user = await _get_or_create_telegram_user(
        session,
        telegram_id=payload.id,
        username=payload.username,
        first_name=payload.first_name,
        referral_code=payload.referral_code,
    )
    return _token_response(user)


@router.post("/telegram-miniapp", response_model=TokenOut)
async def telegram_miniapp(payload: TelegramMiniAppIn, session: AsyncSession = Depends(get_session)) -> TokenOut:
    settings = get_settings()
    verified = verify_telegram_init_data(payload.init_data, settings.telegram_bot_token)
    if verified is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="اطلاعات مینی‌اپ معتبر نیست")
    tg_user = verified["user"]
    user = await _get_or_create_telegram_user(
        session,
        telegram_id=int(tg_user["id"]),
        username=tg_user.get("username"),
        first_name=tg_user.get("first_name"),
        referral_code=payload.referral_code,
    )
    return _token_response(user)


@router.post("/telegram-bot", response_model=TokenOut)
async def telegram_bot_auth(
    payload: TelegramBotAuthIn,
    x_bot_secret: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    settings = get_settings()
    if not settings.telegram_bot_internal_secret or x_bot_secret != settings.telegram_bot_internal_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="کلید داخلی ربات نامعتبر است")
    user = await _get_or_create_telegram_user(
        session,
        telegram_id=payload.telegram_id,
        username=payload.username,
        first_name=payload.first_name,
        referral_code=payload.referral_code,
    )
    return _token_response(user)


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(user)


@router.post("/link-telegram", response_model=UserOut)
async def link_telegram(
    payload: LinkTelegramIn,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserOut:
    settings = get_settings()
    data = payload.model_dump(exclude_none=True)
    if not verify_telegram_login(data, settings.telegram_bot_token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="اطلاعات ورود تلگرام معتبر نیست")
    taken = await session.scalar(select(User).where(User.telegram_id == payload.id, User.id != user.id))
    if taken is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="این حساب تلگرام به کاربر دیگری متصل است")
    user.telegram_id = payload.id
    user.telegram_username = payload.username
    if payload.first_name and not user.first_name:
        user.first_name = payload.first_name
    await session.commit()
    return UserOut.model_validate(user)
