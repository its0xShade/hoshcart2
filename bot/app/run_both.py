from __future__ import annotations

import asyncio
import logging

from app.admin_main import build_admin_bot, build_admin_dispatcher, set_admin_commands
from app.api import backend
from app.config import settings
from app.main import build_bot, build_dispatcher, set_commands

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("hoshcard-dual-bot")


async def run_both() -> None:
    tasks = []
    bots = []

    if settings.bot_token:
        shop_bot = build_bot()
        shop_dp = build_dispatcher()
        await set_commands(shop_bot)
        bots.append(shop_bot)
        tasks.append(asyncio.create_task(shop_dp.start_polling(shop_bot)))
        logger.info("Shop bot polling enabled")

    if settings.admin_bot_token:
        admin_bot = build_admin_bot()
        admin_dp = build_admin_dispatcher()
        await set_admin_commands(admin_bot)
        bots.append(admin_bot)
        tasks.append(asyncio.create_task(admin_dp.start_polling(admin_bot)))
        logger.info("Support & Admin bot polling enabled")

    if not tasks:
        raise SystemExit("At least one of BOT_TOKEN or ADMIN_BOT_TOKEN is required")

    try:
        await asyncio.gather(*tasks)
    finally:
        await backend.close()
        for b in bots:
            await b.session.close()


if __name__ == "__main__":
    asyncio.run(run_both())
