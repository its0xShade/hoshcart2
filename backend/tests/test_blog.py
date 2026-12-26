from sqlalchemy import select

from app.models import User
from app.seed_blog import seed_blog


async def _make_admin(session_factory, email: str) -> None:
    async with session_factory() as s:
        user = await s.scalar(select(User).where(User.email == email))
        user.is_admin = True
        await s.commit()


async def test_blog_seed_and_public_endpoints(client, session_factory):
    async with session_factory() as s:
        created = await seed_blog(s)
        await s.commit()
    assert created == 5

    r = await client.get("/api/blog/posts")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 5
    assert len(data["items"]) == 5
    first = data["items"][0]
    assert first["category"]["slug"] in {"guide", "compare", "troubleshoot", "news"}

    r = await client.get("/api/blog/categories")
    assert r.status_code == 200
    cats = {c["slug"]: c for c in r.json()}
    assert set(cats) == {"guide", "compare", "troubleshoot", "news"}
    assert cats["guide"]["post_count"] == 2

    r = await client.get("/api/blog/posts", params={"category": "compare"})
    assert r.status_code == 200
    assert r.json()["total"] == 2

    r = await client.get("/api/blog/posts", params={"q": "Claude"})
    assert r.status_code == 200
    assert r.json()["total"] >= 1

    slug = first["slug"]
    r = await client.get(f"/api/blog/posts/{slug}")
    assert r.status_code == 200
    assert r.json()["views"] == 0
    assert r.json()["content_md"]

    r = await client.get(f"/api/blog/posts/{slug}", params={"track": "true"})
    assert r.status_code == 200
    assert r.json()["views"] == 1

    r = await client.get(f"/api/blog/posts/{slug}/related")
    assert r.status_code == 200
    assert all(p["slug"] != slug for p in r.json())

    r = await client.get("/api/blog/posts/does-not-exist")
    assert r.status_code == 404


async def test_blog_admin_crud(client, auth_headers, session_factory):
    await _make_admin(session_factory, "buyer@example.com")

    r = await client.post(
        "/api/admin/categories",
        json={"slug": "tips", "name": "نکته‌ها", "description": "نکات کوتاه"},
        headers=auth_headers,
    )
    assert r.status_code == 201, r.text
    category_id = r.json()["id"]

    r = await client.post(
        "/api/admin/posts",
        json={
            "title": "اولین مقاله تستی",
            "excerpt": "خلاصه تست",
            "content_md": "## سلام\n\nاین یک **متن** تستی است.",
            "category_id": category_id,
            "tags": ["تست"],
            "status": "published",
        },
        headers=auth_headers,
    )
    assert r.status_code == 201, r.text
    post = r.json()
    assert post["slug"] == "اولین-مقاله-تستی"
    assert post["published_at"] is not None
    assert post["reading_minutes"] >= 1

    r = await client.get("/api/blog/posts")
    assert r.json()["total"] == 1

    r = await client.put(
        f"/api/admin/posts/{post['id']}",
        json={
            "title": "مقاله ویرایش‌شده",
            "excerpt": "خلاصه جدید",
            "content_md": "متن جدید",
            "category_id": category_id,
            "tags": [],
            "status": "draft",
        },
        headers=auth_headers,
    )
    assert r.status_code == 200, r.text
    assert r.json()["title"] == "مقاله ویرایش‌شده"

    r = await client.get("/api/blog/posts")
    assert r.json()["total"] == 0

    r = await client.delete(f"/api/admin/posts/{post['id']}", headers=auth_headers)
    assert r.status_code == 200

    r = await client.get("/api/admin/posts", headers=auth_headers)
    assert r.status_code == 200
    assert r.json() == []


async def test_blog_admin_requires_admin(client, auth_headers):
    r = await client.get("/api/admin/posts", headers=auth_headers)
    assert r.status_code == 403
    r = await client.post("/api/admin/posts", json={"title": "تست", "content_md": ""}, headers=auth_headers)
    assert r.status_code == 403
