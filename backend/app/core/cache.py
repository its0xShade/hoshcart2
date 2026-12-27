from __future__ import annotations

import time
from typing import Any

from app.core.config import get_settings


class Cache:
    """Redis-backed cache with an in-process fallback for local development."""

    def __init__(self) -> None:
        self._redis = None
        self._memory: dict[str, tuple[Any, float | None]] = {}

    async def connect(self) -> None:
        settings = get_settings()
        if not settings.redis_url:
            return
        try:
            import redis.asyncio as aioredis

            client = aioredis.from_url(settings.redis_url, decode_responses=True)
            await client.ping()
            self._redis = client
        except Exception:
            self._redis = None

    async def close(self) -> None:
        if self._redis is not None:
            await self._redis.aclose()
            self._redis = None

    def _mem_get(self, key: str) -> Any | None:
        entry = self._memory.get(key)
        if entry is None:
            return None
        value, expires_at = entry
        if expires_at is not None and expires_at < time.monotonic():
            self._memory.pop(key, None)
            return None
        return value

    async def get(self, key: str) -> str | None:
        if self._redis is not None:
            return await self._redis.get(key)
        value = self._mem_get(key)
        return None if value is None else str(value)

    async def set(self, key: str, value: str, ttl: int | None = None) -> None:
        if self._redis is not None:
            await self._redis.set(key, value, ex=ttl)
            return
        self._memory[key] = (value, time.monotonic() + ttl if ttl else None)

    async def delete(self, key: str) -> None:
        if self._redis is not None:
            await self._redis.delete(key)
            return
        self._memory.pop(key, None)

    async def incr(self, key: str, ttl: int) -> int:
        if self._redis is not None:
            value = await self._redis.incr(key)
            if value == 1:
                await self._redis.expire(key, ttl)
            return int(value)
        current = int(self._mem_get(key) or 0) + 1
        expires_at = self._memory.get(key, (None, None))[1] or (time.monotonic() + ttl)
        self._memory[key] = (current, expires_at)
        return current


    async def ping(self) -> bool:
        if self._redis is not None:
            try:
                return bool(await self._redis.ping())
            except Exception:
                return False
        return True

    async def acquire_lock(self, key: str, ttl: int = 55) -> bool:
        if self._redis is not None:
            return bool(await self._redis.set(key, "1", nx=True, ex=ttl))
        if self._mem_get(key) is not None:
            return False
        self._memory[key] = ("1", time.monotonic() + ttl)
        return True

    async def release_lock(self, key: str) -> None:
        await self.delete(key)


cache = Cache()
