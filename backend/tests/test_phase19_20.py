from __future__ import annotations

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import InventoryItem, Notification, Plan, Product
from app.services.notifications import render_text
from app.services.vault import encrypt_item


@pytest.mark.asyncio
async def test_phase19_mobile_otp_and_welcome_promo(client: AsyncClient) -> None:
    req_resp = await client.post("/api/auth/mobile/request", json={"phone": "۰۹۱۲۳۴۵۶۷۸۹"})
    assert req_resp.status_code == 200
    data = req_resp.json()
    assert data["phone"] == "09123456789"
    assert data["dev_code"] and len(data["dev_code"]) == 6

    bad_resp = await client.post(
        "/api/auth/mobile/verify",
        json={"phone": "09123456789", "code": "000000"},
    )
    assert bad_resp.status_code == 401

    ok_resp = await client.post(
        "/api/auth/mobile/verify",
        json={"phone": "+989123456789", "code": data["dev_code"], "first_name": "علی"},
    )
    assert ok_resp.status_code == 200
    token_data = ok_resp.json()
    assert token_data["user"]["phone"] == "09123456789"
    assert token_data["welcome_promo_code"] and token_data["welcome_promo_code"].startswith("WELCOME-")

    # Existing user login via mobile OTP does not issue a second welcome promo
    req2 = await client.post("/api/auth/mobile/request", json={"phone": "09123456789"})
    assert req2.status_code == 200
    ok2 = await client.post(
        "/api/auth/mobile/verify",
        json={"phone": "09123456789", "code": req2.json()["dev_code"]},
    )
    assert ok2.status_code == 200
    assert ok2.json()["welcome_promo_code"] is None


@pytest.mark.asyncio
async def test_phase19_20_live_feed_and_bnpl(
    client: AsyncClient,
    session: AsyncSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("TELEGRAM_LIVE_FEED_CHAT_ID", "@HooshCardReport")
    get_settings.cache_clear()
    try:
        product = Product(
            slug="claude-pro-bnpl",
            name="Claude Pro",
            brand="Anthropic",
            tagline="هوش مصنوعی پیشرفته",
            description="اکانت اختصاصی",
            features=[],
        )
        session.add(product)
        await session.flush()

        small_plan = Plan(product_id=product.id, name="۱ ماهه", duration_days=30, price_irr=5_000_000)
        big_plan = Plan(product_id=product.id, name="۳ ماهه", duration_days=90, price_irr=15_000_000)
        session.add_all([small_plan, big_plan])
        await session.flush()

        session.add_all(
            [
                InventoryItem(
                    plan_id=small_plan.id,
                    encrypted_payload=encrypt_item({"email": "small@example.com", "password": "pw"}),
                    status="available",
                ),
                InventoryItem(
                    plan_id=big_plan.id,
                    encrypted_payload=encrypt_item({"email": "bnpl@example.com", "password": "pw"}),
                    status="available",
                ),
            ]
        )
        await session.commit()

        reg = await client.post(
            "/api/auth/register",
            json={"email": "bnpl_buyer@example.com", "password": "Password123!"},
        )
        assert reg.status_code == 201
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
        welcome_code = reg.json()["welcome_promo_code"]
        assert welcome_code

        # Below minimum BNPL threshold
        too_small = await client.post(
            "/api/orders",
            headers=headers,
            json={"plan_id": small_plan.id, "payment_method": "bnpl"},
        )
        assert too_small.status_code == 400

        # Valid BNPL order with welcome promo applied
        order_resp = await client.post(
            "/api/orders",
            headers=headers,
            json={"plan_id": big_plan.id, "payment_method": "bnpl", "promo_code": welcome_code},
        )
        assert order_resp.status_code == 201
        order_data = order_resp.json()
        assert order_data["order"]["amount_irr"] == 13_500_000
        assert order_data["payment"]["gateway"] == "bnpl"

        pay_id = order_data["payment"]["id"]
        mock_pay = await client.get(f"/api/payments/mock/{pay_id}/pay", follow_redirects=False)
        assert mock_pay.status_code == 302

        feed_notif = await session.scalar(
            select(Notification).where(Notification.kind == "live_order_feed")
        )
        assert feed_notif is not None
        assert feed_notif.payload.get("chat_id") == "@HooshCardReport"
        rendered = render_text("live_order_feed", feed_notif.payload)
        assert "Claude Pro" in rendered
    finally:
        get_settings.cache_clear()
