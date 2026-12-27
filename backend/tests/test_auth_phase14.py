from __future__ import annotations

from urllib.parse import parse_qs, urlparse

from sqlalchemy import select

from app.core.config import get_settings
from app.models import Notification, User


async def test_refresh_rotation_and_logout_revocation(client):
    r_reg = await client.post(
        "/api/auth/register", json={"email": "rot@example.com", "password": "password123"}
    )
    assert r_reg.status_code == 201
    access_1 = r_reg.json()["access_token"]
    refresh_1 = r_reg.json()["refresh_token"]
    assert refresh_1

    # Refresh rotates token
    r_ref = await client.post("/api/auth/refresh", json={"refresh_token": refresh_1})
    assert r_ref.status_code == 200
    access_2 = r_ref.json()["access_token"]
    refresh_2 = r_ref.json()["refresh_token"]
    assert refresh_2 != refresh_1

    # Old refresh token rejected
    r_old = await client.post("/api/auth/refresh", json={"refresh_token": refresh_1})
    assert r_old.status_code == 401

    # Logout revokes current access and refresh token
    r_out = await client.post(
        "/api/auth/logout",
        json={"refresh_token": refresh_2},
        headers={"Authorization": f"Bearer {access_2}"},
    )
    assert r_out.status_code == 200

    assert (
        await client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_2}"})
    ).status_code == 401
    assert (await client.post("/api/auth/refresh", json={"refresh_token": refresh_2})).status_code == 401

    # First access token (not logged out) still valid until expiry
    assert (
        await client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_1}"})
    ).status_code == 200


async def test_forgot_and_reset_password_flow(client, session):
    r_reg = await client.post(
        "/api/auth/register", json={"email": "reset@example.com", "password": "oldpassword123"}
    )
    refresh_token = r_reg.json()["refresh_token"]

    # Unknown email returns generic ok (no enumeration)
    r_unknown = await client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"})
    assert r_unknown.status_code == 200

    # Real email queues password_reset notification
    r_forgot = await client.post("/api/auth/forgot-password", json={"email": "reset@example.com"})
    assert r_forgot.status_code == 200

    notif = await session.scalar(
        select(Notification).where(Notification.kind == "password_reset", Notification.email == "reset@example.com")
    )
    assert notif is not None
    raw_token = parse_qs(urlparse(notif.payload["reset_url"]).query)["token"][0]

    r_reset = await client.post(
        "/api/auth/reset-password", json={"token": raw_token, "new_password": "newpassword456"}
    )
    assert r_reset.status_code == 200

    # Token is single-use
    assert (
        await client.post(
            "/api/auth/reset-password", json={"token": raw_token, "new_password": "anotherpassword789"}
        )
    ).status_code == 400

    # Existing refresh token revoked after reset
    assert (await client.post("/api/auth/refresh", json={"refresh_token": refresh_token})).status_code == 401

    # Old password fails, new password works
    assert (
        await client.post("/api/auth/login", json={"email": "reset@example.com", "password": "oldpassword123"})
    ).status_code == 401
    assert (
        await client.post("/api/auth/login", json={"email": "reset@example.com", "password": "newpassword456"})
    ).status_code == 200


async def test_email_verification_flow(client, session):
    r_reg = await client.post(
        "/api/auth/register", json={"email": "verify@example.com", "password": "password123"}
    )
    headers = {"Authorization": f"Bearer {r_reg.json()['access_token']}"}
    assert r_reg.json()["user"]["email_verified"] is False

    r_send = await client.post("/api/auth/send-verification", headers=headers)
    assert r_send.status_code == 200

    notif = await session.scalar(
        select(Notification).where(Notification.kind == "email_verify", Notification.email == "verify@example.com")
    )
    assert notif is not None
    raw_token = parse_qs(urlparse(notif.payload["verify_url"]).query)["token"][0]

    r_ver = await client.post("/api/auth/verify-email", json={"token": raw_token})
    assert r_ver.status_code == 200

    r_me = await client.get("/api/auth/me", headers=headers)
    assert r_me.json()["email_verified"] is True


async def test_admin_ban_and_unban_user(client, session):
    r_admin = await client.post(
        "/api/auth/register", json={"email": "boss@example.com", "password": "password123"}
    )
    admin_id = r_admin.json()["user"]["id"]
    admin_headers = {"Authorization": f"Bearer {r_admin.json()['access_token']}"}
    admin = await session.get(User, admin_id)
    assert admin is not None
    admin.is_admin = True
    await session.commit()

    r_user = await client.post(
        "/api/auth/register", json={"email": "member@example.com", "password": "password123"}
    )
    user_id = r_user.json()["user"]["id"]
    user_headers = {"Authorization": f"Bearer {r_user.json()['access_token']}"}

    # Cannot ban self
    assert (
        await client.patch(f"/api/admin/users/{admin_id}/status", json={"is_active": False}, headers=admin_headers)
    ).status_code == 400

    # Ban member
    r_ban = await client.patch(
        f"/api/admin/users/{user_id}/status", json={"is_active": False}, headers=admin_headers
    )
    assert r_ban.status_code == 200
    assert r_ban.json()["is_active"] is False

    # Banned user blocked on /me and /login
    assert (await client.get("/api/auth/me", headers=user_headers)).status_code == 403
    assert (
        await client.post("/api/auth/login", json={"email": "member@example.com", "password": "password123"})
    ).status_code == 403

    # Unban restores access
    r_unban = await client.patch(
        f"/api/admin/users/{user_id}/status", json={"is_active": True}, headers=admin_headers
    )
    assert r_unban.status_code == 200
    assert (await client.get("/api/auth/me", headers=user_headers)).status_code == 200


async def test_google_oauth_creates_verified_user(client, monkeypatch):
    from app.api import auth as auth_api

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    get_settings.cache_clear()

    async def fake_verify(id_token: str, client_id: str):
        if id_token == "valid-token" and client_id == "test-google-client-id":
            return {"sub": "google-sub-123", "email": "guser@example.com", "name": "Google User"}
        return None

    monkeypatch.setattr(auth_api, "verify_google_id_token", fake_verify)
    try:
        r_bad = await client.post("/api/auth/google", json={"id_token": "bad"})
        assert r_bad.status_code == 401

        r_ok = await client.post("/api/auth/google", json={"id_token": "valid-token"})
        assert r_ok.status_code == 200
        assert r_ok.json()["user"]["email"] == "guser@example.com"
        assert r_ok.json()["user"]["email_verified"] is True
        assert r_ok.json()["refresh_token"]
    finally:
        get_settings.cache_clear()
