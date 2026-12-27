from __future__ import annotations

import base64
import os

os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-key-that-is-long-enough-32")
os.environ.setdefault("VAULT_KEY", base64.b64encode(b"k" * 32).decode())
os.environ.setdefault("TELEGRAM_BOT_TOKEN", "123456:TEST-TOKEN")
os.environ.setdefault("TELEGRAM_BOT_INTERNAL_SECRET", "bot-internal-secret")
os.environ.setdefault("TELEGRAM_ADMIN_CHAT_ID", "")
os.environ.setdefault("FRONTEND_URL", "http://localhost:3000")
os.environ.setdefault("API_URL", "http://localhost:8000")
os.environ.setdefault("REFERRAL_REWARD_IRR", "50000")
os.environ.setdefault("RESERVATION_TTL_SECONDS", "900")

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.core.cache import cache
from app.core.db import Base, get_session
from app.main import app as fastapi_app
from app.models import Plan, Product
from app.services import inventory


@pytest.fixture(autouse=True)
def _reset_cache():
    cache._memory.clear()
    yield
    cache._memory.clear()


@pytest_asyncio.fixture
async def engine():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture
async def session_factory(engine):
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


@pytest_asyncio.fixture
async def session(session_factory):
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def client(session_factory):
    async def override_get_session():
        async with session_factory() as session:
            yield session

    fastapi_app.dependency_overrides[get_session] = override_get_session
    transport = ASGITransport(app=fastapi_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
    fastapi_app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def catalog(session_factory):
    async with session_factory() as session:
        product = Product(
            slug="chatgpt-plus",
            name="ChatGPT Plus",
            brand="OpenAI",
            tagline="test",
            description="test product",
            features=["feature one"],
            accent="#10A37F",
        )
        session.add(product)
        await session.flush()
        plan = Plan(product_id=product.id, name="یک ماهه", duration_days=30, price_irr=690000, price_usdt=12.90)
        session.add(plan)
        await session.flush()
        await inventory.add_items(
            session,
            plan.id,
            [
                {"email": f"acc{n}@example.com", "password": f"pass{n}", "totp_secret": "JBSWY3DPEHPK3PXP"}
                for n in range(1, 4)
            ],
        )
        await session.commit()
        return {"product_id": product.id, "plan_id": plan.id, "slug": product.slug}


@pytest_asyncio.fixture
async def auth_headers(client):
    response = await client.post(
        "/api/auth/register",
        json={"email": "buyer@example.com", "password": "supersecret123", "first_name": "خریدار"},
    )
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
