from sqlalchemy import select

from app.models import User


async def _register(client, email: str, first_name: str) -> dict[str, str]:
    response = await client.post(
        "/api/auth/register",
        json={"email": email, "password": "supersecret123", "first_name": first_name},
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


async def _make_admin(session_factory, email: str) -> None:
    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == email))
        user.is_admin = True
        await s.commit()


async def test_reviews_flow(client, catalog, auth_headers):
    r = await client.get("/api/products/chatgpt-plus/reviews")
    assert r.status_code == 200
    data = r.json()
    assert data["summary"]["count"] == 0
    assert data["items"] == []
    assert data["can_review"] is False

    r = await client.post("/api/products/chatgpt-plus/reviews", json={"rating": 4, "title": "خوب", "body": "تجربه خوبی بود"})
    assert r.status_code == 401

    r = await client.post("/api/products/chatgpt-plus/reviews", json={"rating": 6, "title": "x", "body": "y"}, headers=auth_headers)
    assert r.status_code == 422

    r = await client.post(
        "/api/products/chatgpt-plus/reviews",
        json={"rating": 4, "title": "خوب", "body": "تجربه خوبی بود"},
        headers=auth_headers,
    )
    assert r.status_code == 200, r.text
    review = r.json()
    assert review["rating"] == 4
    assert review["is_verified"] is False
    assert review["user_name"] == "خریدار"

    r = await client.post(
        "/api/products/chatgpt-plus/reviews",
        json={"rating": 5, "title": "عالی", "body": "به‌روزرسانی نظر"},
        headers=auth_headers,
    )
    assert r.status_code == 200
    assert r.json()["id"] == review["id"]
    assert r.json()["rating"] == 5

    headers2 = await _register(client, "second@example.com", "کاربر دوم")
    r = await client.post(
        "/api/products/chatgpt-plus/reviews",
        json={"rating": 3, "title": "", "body": "متوسط بود"},
        headers=headers2,
    )
    assert r.status_code == 200

    r = await client.get("/api/products/chatgpt-plus/reviews")
    data = r.json()
    assert data["summary"]["count"] == 2
    assert data["summary"]["average"] == 4.0
    assert data["summary"]["distribution"]["5"] == 1
    assert data["summary"]["distribution"]["3"] == 1
    assert len(data["items"]) == 2

    r = await client.get("/api/products/chatgpt-plus/reviews", headers=headers2)
    assert r.json()["can_review"] is True
    assert r.json()["my_review"]["rating"] == 3

    r = await client.get("/api/products")
    product = r.json()[0]
    assert product["rating_count"] == 2
    assert product["rating_average"] == 4.0

    r = await client.post("/api/orders", json={"plan_id": catalog["plan_id"], "payment_method": "rial"}, headers=headers2)
    payment_id = r.json()["payment"]["id"]
    await client.get(f"/api/payments/mock/{payment_id}/pay", follow_redirects=False)

    r = await client.post(
        "/api/products/chatgpt-plus/reviews",
        json={"rating": 5, "title": "خریدار", "body": "اکانت تحویل شد"},
        headers=headers2,
    )
    assert r.status_code == 200
    assert r.json()["is_verified"] is True

    r = await client.delete("/api/products/chatgpt-plus/reviews/mine", headers=headers2)
    assert r.status_code == 200
    r = await client.get("/api/products/chatgpt-plus/reviews")
    assert r.json()["summary"]["count"] == 1

    r = await client.get("/api/products/unknown/reviews")
    assert r.status_code == 404


async def test_reviews_admin_moderation(client, catalog, auth_headers, session_factory):
    r = await client.post(
        "/api/products/chatgpt-plus/reviews",
        json={"rating": 2, "title": "بد", "body": "تجربه خوبی نبود"},
        headers=auth_headers,
    )
    review_id = r.json()["id"]

    r = await client.get("/api/admin/reviews", headers=auth_headers)
    assert r.status_code == 403

    await _make_admin(session_factory, "buyer@example.com")

    r = await client.get("/api/admin/reviews", headers=auth_headers)
    assert r.status_code == 200
    assert len(r.json()) == 1
    assert r.json()[0]["product_name"] == "ChatGPT Plus"
    assert r.json()[0]["product_slug"] == "chatgpt-plus"

    r = await client.post(f"/api/admin/reviews/{review_id}/hide", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["status"] == "hidden"

    r = await client.get("/api/products/chatgpt-plus/reviews")
    assert r.json()["summary"]["count"] == 0
    assert r.json()["items"] == []

    r = await client.get("/api/admin/reviews", params={"status": "hidden"}, headers=auth_headers)
    assert len(r.json()) == 1

    r = await client.post(f"/api/admin/reviews/{review_id}/approve", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["status"] == "published"

    r = await client.delete(f"/api/admin/reviews/{review_id}", headers=auth_headers)
    assert r.status_code == 200
    r = await client.get("/api/admin/reviews", headers=auth_headers)
    assert r.json() == []
