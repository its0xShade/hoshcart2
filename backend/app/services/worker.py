from __future__ import annotations

import asyncio
import logging

from app.core.db import get_session_factory
from app.services import notifications, orders

logger = logging.getLogger(__name__)


async def run_once() -> None:
    async with get_session_factory()() as session:
        released = await orders.release_expired(session)
        if released:
            logger.info("Released %s expired reservations", released)
        reminded = await orders.renew_reminders(session)
        if reminded:
            logger.info("Queued %s renewal reminders", reminded)
        sent = await notifications.process_pending(session)
        if sent:
            logger.info("Sent %s notifications", sent)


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
