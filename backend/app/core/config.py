from __future__ import annotations

import base64
import hashlib
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: str = "development"
    frontend_url: str = "http://localhost:3000"
    api_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000"

    secret_key: str = "dev-secret-key-change-me"
    jwt_secret: str = "dev-jwt-secret-change-me"
    jwt_ttl_days: int = 30
    access_token_ttl_minutes: int = 60
    refresh_token_ttl_days: int = 30
    password_reset_ttl_minutes: int = 30
    email_verify_ttl_hours: int = 24
    google_client_id: str = ""
    vault_key: str = ""

    database_url: str = "sqlite+aiosqlite:///./hoshcard.db"
    redis_url: str = ""

    telegram_bot_token: str = ""
    telegram_bot_username: str = ""
    telegram_webhook_secret: str = ""
    telegram_admin_chat_id: str = ""
    telegram_bot_internal_secret: str = ""
    telegram_live_feed_chat_id: str = ""

    sms_provider: str = "mock"
    sms_api_key: str = ""
    sms_sender: str = ""
    sms_template: str = ""
    mobile_otp_ttl_seconds: int = 180

    zarinpal_merchant_id: str = ""
    zarinpal_sandbox: bool = True
    payment_callback_base: str = "http://localhost:8000"

    bnpl_enabled: bool = True
    bnpl_provider: str = "digipay"
    bnpl_api_key: str = ""
    bnpl_min_irr: int = 10000000
    bnpl_installments: int = 4

    welcome_promo_enabled: bool = True
    welcome_promo_percent: int = 10
    welcome_promo_days: int = 7

    crypto_ton_wallet: str = ""
    crypto_usdt_trc20_address: str = ""
    crypto_webhook_secret: str = ""
    trongrid_api_key: str = ""
    toncenter_api_key: str = ""

    llm_base_url: str = "https://api.openai.com/v1"
    llm_api_key: str = ""
    llm_model: str = "gpt-4o-mini"

    reservation_ttl_seconds: int = 900
    warranty_days_default: int = 30
    referral_reward_irr: int = 50000
    renewal_reminder_days: int = 3
    otp_email_enabled: bool = False
    enable_embedded_worker: bool = True

    usd_toman_rate: int = 95000
    rate_source: str = "auto"
    rate_api_url: str = ""
    rate_cache_ttl_seconds: int = 1200

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_from_name: str = "هوش کارت"
    smtp_use_tls: bool = True
    smtp_use_ssl: bool = False

    @property
    def async_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgres://"):
            return "postgresql+asyncpg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+asyncpg://" + url[len("postgresql://") :]
        return url

    @property
    def is_production(self) -> bool:
        return self.environment.lower() in {"production", "prod"}

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def vault_key_bytes(self) -> bytes:
        if self.vault_key:
            raw = base64.b64decode(self.vault_key)
            if len(raw) != 32:
                raise RuntimeError("VAULT_KEY must decode to exactly 32 bytes (base64)")
            return raw
        if self.is_production:
            raise RuntimeError("VAULT_KEY is required in production")
        return hashlib.sha256(self.secret_key.encode()).digest()

    @property
    def email_enabled(self) -> bool:
        return bool(self.smtp_host and self.smtp_from)

    @property
    def mock_payments(self) -> bool:
        return not self.zarinpal_merchant_id and not self.crypto_ton_wallet and not self.crypto_usdt_trc20_address


@lru_cache
def get_settings() -> Settings:
    return Settings()
