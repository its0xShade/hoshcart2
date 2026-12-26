from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class BotSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    bot_token: str = ""
    api_url: str = "http://localhost:8000"
    bot_internal_secret: str = ""
    webhook_secret: str = ""
    webhook_url: str = ""
    webhook_path: str = "/bot/webhook"
    bot_mode: str = "polling"
    port: int = 8080
    frontend_url: str = "http://localhost:3000"


settings = BotSettings()
