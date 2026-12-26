from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

_FAQ_PATH = Path(__file__).resolve().parent.parent / "knowledge" / "faq.json"


@lru_cache
def load_faq() -> list[dict[str, Any]]:
    with _FAQ_PATH.open(encoding="utf-8") as fh:
        return json.load(fh)


def _normalize(text: str) -> str:
    text = text.lower()
    text = text.replace("ي", "ی").replace("ك", "ک").replace("\u200c", " ")
    return re.sub(r"[^\w\s\u0600-\u06FF]", " ", text)


def search(query: str, limit: int = 3) -> list[dict[str, Any]]:
    tokens = {t for t in _normalize(query).split() if len(t) > 1}
    if not tokens:
        return []
    scored: list[tuple[float, dict[str, Any]]] = []
    for entry in load_faq():
        haystack = _normalize(" ".join([entry["title"], entry["answer"], " ".join(entry["keywords"])]))
        score = 0.0
        for token in tokens:
            if token in haystack:
                score += 1.0
            if token in _normalize(" ".join(entry["keywords"])):
                score += 1.5
        if score > 0:
            scored.append((score, entry))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [entry for _, entry in scored[:limit]]
