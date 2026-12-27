from __future__ import annotations

import asyncio
import logging

from app.core.cache import cache
from app.core.db import get_session_factory
from app.services import notifications, orders

logger = logging.getLogger(__name__)
WORKER_LOCK_KEY = "hoshcard:worker:lock"


async def run_once() -> bool:
    acquired = await cache.acquire_lock(WORKER_LOCK_KEY, ttl=55)
    if not acquired:
        return False
    try:
        async with get_session_factory()() as session:
            released = await orders.release_expired(session)
            if released:
                logger.info("Released %s expired reservations", released)
            reminded = await orders.renew_reminders(session)
            if reminded:
                logger.info("Queued %s renewal reminders", reminded)
            renewed = await orders.process_auto_renewals(session)
            if renewed:
                logger.info("Auto-renewed %s orders", renewed)
            sent = await notifications.process_pending(session)
            if sent:
                logger.info("Sent %s notifications", sent)
        return True
    finally:
        await cache.release_lock(WORKER_LOCK_KEY)


async def worker_loop(stop_event: asyncio.Event, interval_seconds: int = 30) -> None:
    while not stop_event.is_set():
        try:
            await run_once()
        except Exception:  # noqa: BLE001
            logger.exception("Background worker iteration failed")
        try:
            await asyncio.wait_for(stop_event.wait(), timeout=interval_seconds)
        except TimeoutError:
            continue
