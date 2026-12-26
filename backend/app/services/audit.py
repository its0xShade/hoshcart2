from __future__ import annotations

from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog


def log(
    session: AsyncSession,
    actor_id: str | None,
    action: str,
    *,
    entity: str = "",
    entity_id: str | None = None,
    meta: dict[str, Any] | None = None,
) -> AuditLog:
    entry = AuditLog(actor_id=actor_id, action=action, entity=entity, entity_id=entity_id, meta=meta or {})
    session.add(entry)
    return entry
