from __future__ import annotations

import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.types import BotCommand

from app.admin_handlers import admin_router
from app.api import backend
from app.config import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("hoshcard-admin-bot")


def build_admin_bot() -> Bot:
    return Bot(token=settings.admin_bot_token, default=DefaultBotProperties(parse_mode=ParseMode.HTML))


def build_admin_dispatcher() -> Dispatcher:
    dp = Dispatcher()
    dp.include_router(admin_router)
    return dp


async def set_admin_commands(bot: Bot) -> None:
    await bot.set_my_commands(
        [
            BotCommand(command="start", description="شروع پشتیبانی / پنل ادمین"),
            BotCommand(command="admin", description="منوی مدیریت (ادمین)"),
        ]
    )


async def run_admin_polling() -> None:
    if not settings.admin_bot_token:
        raise SystemExit("ADMIN_BOT_TOKEN is required")
    bot = build_admin_bot()
    dp = build_admin_dispatcher()
    await set_admin_commands(bot)
    logger.info("Support & Admin bot started (polling)")
    try:
        await dp.start_polling(bot)
    finally:
        await backend.close()
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(run_admin_polling())
