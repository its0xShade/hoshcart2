from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.models import Notification, Order, User
from app.services import orders as orders_service


async def test_promo_code_validate_and_apply_to_order(client, session, catalog, auth_headers):
    r_me = await client.get("/api/auth/me", headers=auth_headers)
    user = await session.get(User, r_me.json()["id"])
    user.is_admin = True
    await session.commit()

    # Create 20% off promo
    r_promo = await client.post(
        "/api/admin/promos",
        json={"code": "SAVE20", "kind": "percent", "value": 20, "max_uses": 5},
        headers=auth_headers,
    )
    assert r_promo.status_code == 201
    assert r_promo.json()["code"] == "SAVE20"

    # Validate promo publicly
    r_val = await client.post(
        "/api/promos/validate",
        json={"code": "save20", "plan_id": catalog["plan_id"]},
    )
    assert r_val.status_code == 200
    assert r_val.json()["discount_irr"] == 138000
    assert r_val.json()["final_price_irr"] == 552000

    # Apply promo to order
    r_order = await client.post(
        "/api/orders",
        json={"plan_id": catalog["plan_id"], "payment_method": "rial", "promo_code": "save20"},
        headers=auth_headers,
    )
    assert r_order.status_code == 201
    assert r_order.json()["order"]["amount_irr"] == 552000
    assert r_order.json()["order"]["discount_irr"] == 138000
    assert r_order.json()["order"]["promo_code"] == "SAVE20"


async def test_stock_alert_triggers_on_inventory_add(client, session, catalog, auth_headers):
    r_me = await client.get("/api/auth/me", headers=auth_headers)
    user = await session.get(User, r_me.json()["id"])
    user.is_admin = True
    await session.commit()

    r_alert = await client.post(
        f"/api/products/{catalog['slug']}/stock-alert",
        json={"plan_id": catalog["plan_id"], "email": "waiter@example.com"},
    )
    assert r_alert.status_code == 201

    r_add = await client.post(
        "/api/admin/inventory",
        json={"plan_id": catalog["plan_id"], "items": [{"email": "new@example.com", "password": "pw"}]},
        headers=auth_headers,
    )
    assert r_add.status_code == 201

    notif = await session.scalar(
        select(Notification).where(Notification.kind == "back_in_stock", Notification.email == "waiter@example.com")
    )
    assert notif is not None


async def test_bundle_create_and_list(client, session, catalog, auth_headers):
    r_me = await client.get("/api/auth/me", headers=auth_headers)
    user = await session.get(User, r_me.json()["id"])
    user.is_admin = True
    await session.commit()

    r_create = await client.post(
        "/api/admin/bundles",
        json={
            "slug": "dev-pack",
            "name": "پکیج برنامه‌نویس",
            "plan_ids": [catalog["plan_id"], "plan-2"],
            "discount_percent": 15,
        },
        headers=auth_headers,
    )
    assert r_create.status_code == 201

    r_list = await client.get("/api/bundles")
    assert r_list.status_code == 200
    assert any(b["slug"] == "dev-pack" for b in r_list.json())


async def test_auto_renew_toggle_and_worker(client, session, catalog, auth_headers):
    r_me = await client.get("/api/auth/me", headers=auth_headers)
    user = await session.get(User, r_me.json()["id"])
    user.wallet_balance = 2_000_000
    await session.commit()

    r_order = await client.post(
        "/api/orders",
        json={"plan_id": catalog["plan_id"], "payment_method": "wallet"},
        headers=auth_headers,
    )
    assert r_order.status_code == 201
    order_id = r_order.json()["order"]["id"]

    r_toggle = await client.patch(
        f"/api/orders/{order_id}/auto-renew",
        json={"enabled": True},
        headers=auth_headers,
    )
    assert r_toggle.status_code == 200
    assert r_toggle.json()["auto_renew"] is True

    # Force expiry within 12h so auto-renew picks it up
    order = await session.get(Order, order_id)
    order.expires_at = datetime.now(UTC) + timedelta(hours=12)
    await session.commit()

    renewed = await orders_service.process_auto_renewals(session)
    assert renewed == 1


async def test_phase18_analytics_bulk_import_lookup_invoice(client, session, catalog, auth_headers):
    r_me = await client.get("/api/auth/me", headers=auth_headers)
    user = await session.get(User, r_me.json()["id"])
    user.is_admin = True
    await session.commit()

    # Bulk CSV import with 1 valid row and 1 invalid TOTP row
    csv_body = "email,password,totp_secret\nok@example.com,pass123,JBSWY3DPEHPK3PXP\nbad@example.com,pw,!!!BAD!!!"
    r_imp = await client.post(
        "/api/admin/inventory/import",
        json={"plan_id": catalog["plan_id"], "format": "csv", "content": csv_body},
        headers=auth_headers,
    )
    assert r_imp.status_code == 201
    assert r_imp.json()["added"] == 1
    assert len(r_imp.json()["errors"]) == 1

    # Place an order to verify analytics, lookup, and invoice
    r_order = await client.post(
        "/api/orders",
        json={"plan_id": catalog["plan_id"], "payment_method": "rial"},
        headers=auth_headers,
    )
    order_id = r_order.json()["order"]["id"]
    payment_id = r_order.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    r_analytics = await client.get("/api/admin/analytics", headers=auth_headers)
    assert r_analytics.status_code == 200
    assert r_analytics.json()["delivered_orders"] >= 1
    assert r_analytics.json()["conversion_rate"] > 0

    r_lookup = await client.post(
        "/api/orders/lookup",
        json={"order_id": order_id, "email": "buyer@example.com"},
    )
    assert r_lookup.status_code == 200
    assert r_lookup.json()["status"] == "delivered"

    # Wrong email rejected
    assert (
        await client.post("/api/orders/lookup", json={"order_id": order_id, "email": "wrong@example.com"})
    ).status_code == 404

    r_inv = await client.get(f"/api/orders/{order_id}/invoice", headers=auth_headers)
    assert r_inv.status_code == 200
    assert "فاکتور فروش هوش کارت" in r_inv.text
