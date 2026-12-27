from __future__ import annotations

import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.types import BotCommand
from aiogram.webhook.aiohttp_server import SimpleRequestHandler, setup_application
from aiohttp import web

from app.api import backend
from app.config import settings
from app.handlers import router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("hoshcard-bot")


def build_bot() -> Bot:
    return Bot(token=settings.bot_token, default=DefaultBotProperties(parse_mode=ParseMode.HTML))


def build_dispatcher() -> Dispatcher:
    dp = Dispatcher()
    dp.include_router(router)
    return dp


async def set_commands(bot: Bot) -> None:
    await bot.set_my_commands(
        [
            BotCommand(command="start", description="شروع و منوی اصلی"),
            BotCommand(command="menu", description="نمایش منو"),
        ]
    )


async def run_webhook(bot: Bot, dp: Dispatcher) -> None:
    app = web.Application()
    SimpleRequestHandler(dispatcher=dp, bot=bot, secret_token=settings.webhook_secret or None).register(
        app, path=settings.webhook_path
    )
    setup_application(app, dp, bot=bot)

    async def healthz(_: web.Request) -> web.Response:
        return web.json_response({"status": "ok", "service": "hoshcard-bot"})

    app.router.add_get("/healthz", healthz)

    async def on_startup(_: web.Application) -> None:
        await set_commands(bot)
        if settings.webhook_url:
            await bot.set_webhook(
                settings.webhook_url,
                secret_token=settings.webhook_secret or None,
                drop_pending_updates=True,
            )
            logger.info("Webhook set to %s", settings.webhook_url)

    async def on_shutdown(_: web.Application) -> None:
        await backend.close()
        await bot.session.close()

    app.on_startup.append(on_startup)
    app.on_shutdown.append(on_shutdown)

    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, host="0.0.0.0", port=settings.port)
    await site.start()
    logger.info("Webhook server listening on 0.0.0.0:%s", settings.port)
    try:
        await asyncio.Event().wait()
    finally:
        await runner.cleanup()


async def run_polling(bot: Bot, dp: Dispatcher) -> None:
    await set_commands(bot)
    try:
        await dp.start_polling(bot)
    finally:
        await backend.close()
        await bot.session.close()


def main() -> None:
    if not settings.bot_token:
        raise SystemExit("BOT_TOKEN is required")
    bot = build_bot()
    dp = build_dispatcher()
    if settings.bot_mode == "webhook":
        asyncio.run(run_webhook(bot, dp))
    else:
        asyncio.run(run_polling(bot, dp))


if __name__ == "__main__":
    main()
