from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy import text

from app.api.router import api_router
from app.core.cache import cache
from app.core.config import get_settings
from app.core.db import Base, dispose_engine, get_engine, get_session_factory
from app.services import rates
from app.services.worker import worker_loop

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("hoshcard")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    await cache.connect()
    if settings.database_url.startswith("sqlite"):
        async with get_engine().begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    stop_event = asyncio.Event()
    worker_task: asyncio.Task | None = None
    if settings.enable_embedded_worker:
        worker_task = asyncio.create_task(worker_loop(stop_event))
    try:
        yield
    finally:
        stop_event.set()
        if worker_task is not None:
            worker_task.cancel()
            try:
                await worker_task
            except (asyncio.CancelledError, Exception):  # noqa: BLE001
                pass
        await cache.close()
        await dispose_engine()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="HooshCard API",
        version="1.0.0",
        docs_url="/docs" if not settings.is_production else None,
        redoc_url=None,
        lifespan=lifespan,
    )
    allowed_origins = settings.cors_origin_list or (
        [] if settings.is_production else ["http://localhost:3000"]
    )
    app.add_middleware(GZipMiddleware, minimum_size=500)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    _PUBLIC_CACHE_PREFIXES = (
        "/api/products",
        "/api/rates",
        "/api/blog/posts",
        "/api/blog/categories",
        "/api/compare",
    )

    @app.middleware("http")
    async def add_public_cache_headers(request: Request, call_next):
        response = await call_next(request)
        if (
            request.method == "GET"
            and response.status_code == 200
            and "authorization" not in request.headers
            and request.url.path.startswith(_PUBLIC_CACHE_PREFIXES)
        ):
            response.headers.setdefault(
                "Cache-Control", "public, s-maxage=60, stale-while-revalidate=300"
            )
        return response
    app.include_router(api_router)

    @app.get("/healthz")
    async def healthz() -> dict:
        return {"status": "ok", "service": "hoshcard-api"}

    @app.get("/healthz/deep")
    @app.get("/api/healthz/deep")
    async def healthz_deep() -> dict:
        checks: dict[str, dict] = {}
        try:
            async with get_session_factory()() as session:
                await session.execute(text("SELECT 1"))
            checks["database"] = {"ok": True}
        except Exception as exc:  # noqa: BLE001
            logger.exception("Deep healthcheck DB error")
            checks["database"] = {"ok": False, "error": str(exc)[:120]}

        cache_ok = await cache.ping()
        checks["cache"] = {"ok": cache_ok, "backend": "redis" if cache._redis is not None else "memory"}

        try:
            rate_info = await rates.get_rate()
            checks["rates"] = {"ok": True, "source": rate_info.source, "stale": rate_info.stale}
        except Exception:  # noqa: BLE001
            checks["rates"] = {"ok": False}

        checks["payments"] = {
            "ok": True,
            "mode": "mock" if settings.mock_payments else "live",
        }

        all_ok = all(item.get("ok", False) for item in checks.values())
        return {
            "status": "ok" if all_ok else "degraded",
            "service": "hoshcard-api",
            "checks": checks,
        }

    return app


app = create_app()
