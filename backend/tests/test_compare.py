from app.models import Plan, Product
from app.seed_blog import seed_blog


async def _add_second_product(session_factory) -> None:
    async with session_factory() as s:
        product = Product(
            slug="claude-pro",
            name="Claude Pro",
            brand="Anthropic",
            tagline="test",
            description="test product",
            features=["نوشتار دقیق", "کدنویسی تمیز"],
            accent="#D97757",
            sort_order=2,
        )
        s.add(product)
        await s.flush()
        s.add(Plan(product_id=product.id, name="یک ماهه", duration_days=30, price_irr=640000, price_usdt=11.90))
        await s.commit()


async def test_compare_list_and_detail(client, catalog, session_factory):
    await _add_second_product(session_factory)

    r = await client.get("/api/compare")
    assert r.status_code == 200, r.text
    items = r.json()
    assert len(items) == 1
    item = items[0]
    assert item["slug"] == "chatgpt-plus-vs-claude-pro"
    assert item["a"]["slug"] == "chatgpt-plus"
    assert item["b"]["slug"] == "claude-pro"
    assert "ChatGPT Plus" in item["title"]

    r = await client.get("/api/compare/chatgpt-plus-vs-claude-pro")
    assert r.status_code == 200, r.text
    detail = r.json()
    assert detail["a"]["slug"] == "chatgpt-plus"
    assert detail["b"]["slug"] == "claude-pro"
    labels = [row["label"] for row in detail["rows"]]
    assert "قیمت پایه" in labels
    assert "بهترین برای" in labels
    assert detail["verdict"]
    assert len(detail["faqs"]) >= 4
    assert any("ارزان‌تر" in faq["question"] for faq in detail["faqs"])

    r = await client.get("/api/compare/chatgpt-plus-vs-unknown")
    assert r.status_code == 404
    r = await client.get("/api/compare/chatgpt-plus")
    assert r.status_code == 404


async def test_product_landing(client, catalog, session_factory):
    await _add_second_product(session_factory)
    async with session_factory() as s:
        await seed_blog(s)
        await s.commit()

    r = await client.get("/api/products/chatgpt-plus/landing")
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["product"]["slug"] == "chatgpt-plus"
    assert len(data["faqs"]) >= 5
    assert any("ChatGPT Plus" in faq["question"] for faq in data["faqs"])
    assert len(data["comparisons"]) == 1
    assert data["comparisons"][0]["slug"] == "chatgpt-plus-vs-claude-pro"
    assert len(data["posts"]) >= 1
    assert all("ChatGPT" in post["title"] or "ChatGPT" in post["excerpt"] or "ChatGPT" in " ".join(post["tags"]) for post in data["posts"])

    r = await client.get("/api/products/unknown/landing")
    assert r.status_code == 404
