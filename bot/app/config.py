from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class BotSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Shop Bot (خرید و تحویل آنی)
    bot_token: str = ""
    api_url: str = "http://localhost:8000"
    bot_internal_secret: str = ""
    webhook_secret: str = ""
    webhook_url: str = ""
    webhook_path: str = "/bot/webhook"
    bot_mode: str = "polling"
    port: int = 8080
    frontend_url: str = "http://localhost:3000"

    # Support & Admin Bot (پشتیبانی و مدیریت ادمین)
    admin_bot_token: str = ""
    admin_telegram_ids: str = ""
    support_bot_username: str = ""
    shop_bot_username: str = ""
    live_feed_channel: str = ""
    bnpl_min_irr: int = 10_000_000

    @property
    def admin_id_set(self) -> set[int]:
        ids: set[int] = set()
        for part in self.admin_telegram_ids.replace(" ", "").split(","):
            if part.isdigit():
                ids.add(int(part))
        return ids


settings = BotSettings()
