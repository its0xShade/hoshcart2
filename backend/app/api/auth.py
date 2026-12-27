from __future__ import annotations

import hmac
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache
from app.core.config import get_settings
from app.core.db import get_session
from app.core.deps import get_current_user
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_google_id_token,
    verify_password,
    verify_telegram_init_data,
    verify_telegram_login,
)
from app.models import AuthToken, User
from app.schemas.schemas import (
    ForgotPasswordIn,
    GoogleAuthIn,
    LinkTelegramIn,
    LoginIn,
    LogoutIn,
    MobileOtpRequestIn,
    MobileOtpRequestOut,
    MobileOtpVerifyIn,
    RefreshIn,
    RegisterIn,
    ResetPasswordIn,
    TelegramBotAuthIn,
    TelegramLoginIn,
    TelegramMiniAppIn,
    TokenOut,
    UserOut,
    VerifyEmailIn,
)
from app.services import notifications, promos, referral, sms

router = APIRouter(prefix="/auth", tags=["auth"])
_optional_bearer = HTTPBearer(auto_error=False)


def _as_utc(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=UTC)


async def _issue_refresh_token(session: AsyncSession, user_id: str) -> str:
    settings = get_settings()
    raw, token_hash = generate_opaque_token()
    session.add(
        AuthToken(
            user_id=user_id,
            kind="refresh",
            token_hash=token_hash,
            expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_ttl_days),
        )
    )
    return raw


async def _revoke_user_refresh_tokens(session: AsyncSession, user_id: str) -> None:
    await session.execute(
        update(AuthToken)
        .where(
            AuthToken.user_id == user_id,
            AuthToken.kind == "refresh",
            AuthToken.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(UTC))
    )


async def _token_response(
    session: AsyncSession,
    user: User,
    *,
    welcome_promo_code: str | None = None,
) -> TokenOut:
    refresh_token = await _issue_refresh_token(session, user.id)
    await session.commit()
    return TokenOut(
        access_token=create_access_token(user.id, is_admin=user.is_admin),
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
        welcome_promo_code=welcome_promo_code,
    )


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
async def register(
    payload: RegisterIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    client_ip = request.client.host if request.client else "unknown"
    attempts = await cache.incr(f"auth:register:{client_ip}", ttl=60)
    if attempts > 10:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌های ثبت‌نام زیاد است؛ کمی صبر کنید",
        )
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
    welcome_code = await promos.issue_welcome_promo(session, user)
    return await _token_response(session, user, welcome_promo_code=welcome_code)


@router.post("/login", response_model=TokenOut)
async def login(
    payload: LoginIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    client_ip = request.client.host if request.client else "unknown"
    email = payload.email.lower().strip()
    attempts = await cache.incr(f"auth:login:{client_ip}:{email}", ttl=60)
    if attempts > 10:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد تلاش‌های ورود زیاد است؛ یک دقیقه صبر کنید",
        )
    user = await session.scalar(select(User).where(User.email == email))
    if user is None or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="ایمیل یا رمز عبور اشتباه است")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
    return await _token_response(session, user)


@router.post("/mobile/request", response_model=MobileOtpRequestOut)
async def request_mobile_otp(
    payload: MobileOtpRequestIn,
    request: Request,
) -> MobileOtpRequestOut:
    settings = get_settings()
    try:
        phone = sms.normalize_iran_phone(payload.phone)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None

    client_ip = request.client.host if request.client else "unknown"
    ip_hits = await cache.incr(f"auth:mobile_req_ip:{client_ip}", ttl=600)
    phone_hits = await cache.incr(f"auth:mobile_req:{phone}", ttl=600)
    if ip_hits > 15 or phone_hits > 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌های کد تایید زیاد است؛ چند دقیقه صبر کنید",
        )

    code = f"{secrets.randbelow(900000) + 100000}"
    await cache.set(f"mobile_otp:{phone}", hash_token(f"{phone}:{code}"), ttl=settings.mobile_otp_ttl_seconds)
    await cache.delete(f"mobile_otp_tries:{phone}")
    sent = await sms.send_otp_sms(phone, code)
    if not sent:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="ارسال پیامک با خطا مواجه شد")

    dev_code = code if (not settings.is_production and settings.sms_provider.lower() == "mock") else None
    return MobileOtpRequestOut(
        ok=True,
        phone=phone,
        ttl_seconds=settings.mobile_otp_ttl_seconds,
        dev_code=dev_code,
    )


@router.post("/mobile/verify", response_model=TokenOut)
async def verify_mobile_otp(
    payload: MobileOtpVerifyIn,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    try:
        phone = sms.normalize_iran_phone(payload.phone)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from None

    tries = await cache.incr(f"mobile_otp_tries:{phone}", ttl=600)
    if tries > 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد تلاش‌های اشتباه زیاد است؛ کد جدید درخواست دهید",
        )

    expected_hash = await cache.get(f"mobile_otp:{phone}")
    code = payload.code.strip()
    if not expected_hash or not hmac.compare_digest(expected_hash, hash_token(f"{phone}:{code}")):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="کد تایید نامعتبر یا منقضی شده است")

    await cache.delete(f"mobile_otp:{phone}")
    await cache.delete(f"mobile_otp_tries:{phone}")

    user = await session.scalar(select(User).where(User.phone == phone))
    if user is not None:
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
        return await _token_response(session, user)

    user = User(
        phone=phone,
        first_name=payload.first_name.strip() if payload.first_name else None,
        referral_code=await referral.unique_referral_code(session),
    )
    session.add(user)
    await session.flush()
    await referral.apply_referral_code(session, user, payload.referral_code)
    welcome_code = await promos.issue_welcome_promo(session, user)
    return await _token_response(session, user, welcome_promo_code=welcome_code)


@router.post("/refresh", response_model=TokenOut)
async def refresh_token(
    payload: RefreshIn,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    token_hash = hash_token(payload.refresh_token)
    record = await session.scalar(
        select(AuthToken).where(AuthToken.token_hash == token_hash, AuthToken.kind == "refresh")
    )
    now = datetime.now(UTC)
    if (
        record is None
        or record.revoked_at is not None
        or record.used_at is not None
        or _as_utc(record.expires_at) < now
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="توکن بازیابی نامعتبر یا منقضی است")
    user = await session.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری غیرفعال است")
    record.revoked_at = now
    record.used_at = now
    return await _token_response(session, user)


@router.post("/logout")
async def logout(
    payload: LogoutIn | None = None,
    credentials: HTTPAuthorizationCredentials | None = Depends(_optional_bearer),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if credentials is not None:
        decoded = decode_access_token(credentials.credentials)
        if decoded and decoded.get("jti"):
            ttl = max(60, int(decoded.get("exp", 0) - datetime.now(UTC).timestamp()))
            await cache.set(f"jwt:revoked:{decoded['jti']}", "1", ttl=ttl)
    if payload and payload.refresh_token:
        token_hash = hash_token(payload.refresh_token)
        record = await session.scalar(
            select(AuthToken).where(AuthToken.token_hash == token_hash, AuthToken.kind == "refresh")
        )
        if record is not None and record.revoked_at is None:
            record.revoked_at = datetime.now(UTC)
            await session.commit()
    return {"ok": True}


@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> dict:
    client_ip = request.client.host if request.client else "unknown"
    attempts = await cache.incr(f"auth:forgot:{client_ip}", ttl=300)
    if attempts > 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌ها زیاد است؛ چند دقیقه بعد تلاش کنید",
        )
    email = payload.email.lower().strip()
    user = await session.scalar(select(User).where(User.email == email))
    if user is not None and user.is_active:
        settings = get_settings()
        raw, token_hash = generate_opaque_token()
        session.add(
            AuthToken(
                user_id=user.id,
                kind="reset_password",
                token_hash=token_hash,
                expires_at=datetime.now(UTC) + timedelta(minutes=settings.password_reset_ttl_minutes),
            )
        )
        reset_url = f"{settings.frontend_url.rstrip('/')}/reset-password?token={raw}"
        notifications.enqueue(
            session,
            "password_reset",
            {"reset_url": reset_url, "ttl_minutes": settings.password_reset_ttl_minutes},
            user_id=user.id,
            email=user.email,
        )
        await session.commit()
    return {"ok": True, "message": "اگر این ایمیل در سیستم ثبت شده باشد، لینک بازیابی ارسال خواهد شد."}


@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordIn,
    session: AsyncSession = Depends(get_session),
) -> dict:
    token_hash = hash_token(payload.token)
    record = await session.scalar(
        select(AuthToken).where(AuthToken.token_hash == token_hash, AuthToken.kind == "reset_password")
    )
    now = datetime.now(UTC)
    if (
        record is None
        or record.used_at is not None
        or record.revoked_at is not None
        or _as_utc(record.expires_at) < now
    ):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="لینک بازیابی نامعتبر یا منقضی شده است")
    user = await session.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="کاربر معتبر نیست")
    user.password_hash = hash_password(payload.new_password)
    record.used_at = now
    await _revoke_user_refresh_tokens(session, user.id)
    await session.commit()
    return {"ok": True, "message": "رمز عبور با موفقیت تغییر کرد."}


@router.post("/send-verification")
async def send_verification(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if not user.email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ایمیلی برای این حساب ثبت نشده است")
    if user.email_verified:
        return {"ok": True, "already_verified": True}
    attempts = await cache.incr(f"auth:verify-send:{user.id}", ttl=300)
    if attempts > 3:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="تعداد درخواست‌های ارسال ایمیل زیاد است؛ کمی صبر کنید",
        )
    settings = get_settings()
    raw, token_hash = generate_opaque_token()
    session.add(
        AuthToken(
            user_id=user.id,
            kind="verify_email",
            token_hash=token_hash,
            expires_at=datetime.now(UTC) + timedelta(hours=settings.email_verify_ttl_hours),
        )
    )
    verify_url = f"{settings.frontend_url.rstrip('/')}/verify-email?token={raw}"
    notifications.enqueue(
        session,
        "email_verify",
        {"verify_url": verify_url, "ttl_hours": settings.email_verify_ttl_hours},
        user_id=user.id,
        email=user.email,
    )
    await session.commit()
    return {"ok": True}


@router.post("/verify-email")
async def verify_email(
    payload: VerifyEmailIn,
    session: AsyncSession = Depends(get_session),
) -> dict:
    token_hash = hash_token(payload.token)
    record = await session.scalar(
        select(AuthToken).where(AuthToken.token_hash == token_hash, AuthToken.kind == "verify_email")
    )
    now = datetime.now(UTC)
    if (
        record is None
        or record.used_at is not None
        or record.revoked_at is not None
        or _as_utc(record.expires_at) < now
    ):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="لینک تأیید نامعتبر یا منقضی شده است")
    user = await session.get(User, record.user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="کاربر پیدا نشد")
    user.email_verified = True
    user.email_verified_at = now
    record.used_at = now
    await session.commit()
    return {"ok": True}


@router.post("/google", response_model=TokenOut)
async def google_login(
    payload: GoogleAuthIn,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    settings = get_settings()
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ورود با گوگل در حال حاضر فعال نیست",
        )
    info = await verify_google_id_token(payload.id_token, settings.google_client_id)
    if info is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="توکن گوگل معتبر نیست")
    user = await session.scalar(select(User).where(User.google_sub == info["sub"]))
    if user is None:
        user = await session.scalar(select(User).where(User.email == info["email"]))
    if user is not None:
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
        if not user.google_sub:
            user.google_sub = info["sub"]
        if not user.email_verified:
            user.email_verified = True
            user.email_verified_at = datetime.now(UTC)
        if not user.first_name and info.get("name"):
            user.first_name = info["name"]
        return await _token_response(session, user)

    user = User(
        email=info["email"],
        google_sub=info["sub"],
        first_name=info.get("name"),
        email_verified=True,
        email_verified_at=datetime.now(UTC),
        referral_code=await referral.unique_referral_code(session),
    )
    session.add(user)
    await session.flush()
    await referral.apply_referral_code(session, user, payload.referral_code)
    welcome_code = await promos.issue_welcome_promo(session, user)
    return await _token_response(session, user, welcome_promo_code=welcome_code)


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
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
    return await _token_response(session, user)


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
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
    return await _token_response(session, user)


@router.post("/telegram-bot", response_model=TokenOut)
async def telegram_bot_auth(
    payload: TelegramBotAuthIn,
    x_bot_secret: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    settings = get_settings()
    if (
        not settings.telegram_bot_internal_secret
        or not x_bot_secret
        or not hmac.compare_digest(x_bot_secret, settings.telegram_bot_internal_secret)
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="کلید داخلی ربات نامعتبر است")
    user = await _get_or_create_telegram_user(
        session,
        telegram_id=payload.telegram_id,
        username=payload.username,
        first_name=payload.first_name,
        referral_code=payload.referral_code,
    )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="حساب کاربری شما مسدود شده است")
    return await _token_response(session, user)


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


@router.delete("/unlink-telegram", response_model=UserOut)
async def unlink_telegram(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserOut:
    if not user.email and not user.google_sub:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="برای قطع اتصال تلگرام، ابتدا ایمیل یا حساب گوگل را ثبت کنید",
        )
    user.telegram_id = None
    user.telegram_username = None
    await session.commit()
    return UserOut.model_validate(user)
