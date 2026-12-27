from app.services import rates


async def test_rate_manual_fallback(client, monkeypatch):
    rates.reset_cache()

    async def no_live(url: str) -> int | None:
        return None

    monkeypatch.setattr(rates, "fetch_live_rate", no_live)
    r = await client.get("/api/rates")
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["usd_toman"] == 95000
    assert data["source"] == "manual"
    assert data["stale"] is True
    assert data["updated_at"]


async def test_rate_live_and_cache(client, monkeypatch):
    rates.reset_cache()
    calls = {"count": 0}

    async def live(url: str) -> int | None:
        calls["count"] += 1
        return 104000

    monkeypatch.setattr(rates, "fetch_live_rate", live)
    r = await client.get("/api/rates")
    assert r.status_code == 200
    data = r.json()
    assert data["usd_toman"] == 104000
    assert data["source"] == "live"
    assert data["stale"] is False
    assert calls["count"] == 1

    r = await client.get("/api/rates")
    assert r.json()["usd_toman"] == 104000
    assert calls["count"] == 1
    rates.reset_cache()


def test_parse_rate_payloads():
    assert rates._parse_rate({"lastTradePrice": "104500.5"}) == 104500
    assert rates._parse_rate({"rates": {"IRT": 98000}}) == 98000
    assert rates._parse_rate({"rates": {"IRR": 990000}}) == 99000
    assert rates._parse_rate({"foo": "bar"}) is None
    assert rates._parse_rate("not a dict") is None
    assert rates.irr_to_usd(690000, 100000) == 0.69
    assert rates.irr_to_usd(690000, 0) == 0.0


def test_parse_tgju_html():
    sample = '<span data-col="info.last_trade.PDrCotVal">2,854,100</span>'
    assert rates._parse_tgju_html(sample) == 285410
    assert rates._parse_tgju_html("<div>no price</div>") is None
