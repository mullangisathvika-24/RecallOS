import hashlib
import json
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Memory
from app.schemas import MemoryCreate, MemorySource


def compute_content_hash(content: str, source: MemorySource | str) -> str:
    """Compute a deterministic SHA-256 hash from normalized whitespace and source."""
    normalized_content = " ".join(content.split())
    source_value = source.value if isinstance(source, MemorySource) else str(source).strip().lower()
    digest_input = f"{source_value}:{normalized_content}".encode("utf-8")
    return hashlib.sha256(digest_input).hexdigest()


async def find_memory_by_hash(db: AsyncSession, content_hash: str) -> Memory | None:
    """Look up an existing memory record by its metadata content_hash."""
    stmt = (
        select(Memory)
        .where(Memory.metadata_.contains({"content_hash": content_hash}))
        .limit(1)
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


def normalize_tags(tags: list[str] | None) -> list[str]:
    """Trim whitespace, lowercase, drop empty entries, and deduplicate preserving order."""
    if not tags:
        return []
    seen: set[str] = set()
    normalized: list[str] = []
    for raw_tag in tags:
        tag = raw_tag.strip().lower()
        if not tag or tag in seen:
            continue
        seen.add(tag)
        normalized.append(tag)
    return normalized


def sanitize_metadata(metadata: dict[str, Any] | None) -> dict[str, Any]:
    """Validate JSON-serializability and strip blank keys/string whitespace at top level."""
    if not metadata:
        return {}

    cleaned: dict[str, Any] = {}
    for raw_key, value in metadata.items():
        key = str(raw_key).strip()
        if not key or value is None:
            continue
        cleaned[key] = value.strip() if isinstance(value, str) else value

    try:
        json.dumps(cleaned, allow_nan=False)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"metadata must be JSON-serializable: {exc}") from exc

    return cleaned


async def ingest_memory(
    db: AsyncSession,
    payload: MemoryCreate,
    *,
    commit: bool = True,
) -> Memory:
    """Normalize inputs and persist a Memory record (embedding left None until Phase 2)."""
    sanitized_meta = sanitize_metadata(payload.metadata)
    sanitized_meta["content_hash"] = compute_content_hash(payload.content, payload.source)

    memory = Memory(
        content=payload.content,
        source=payload.source.value,
        tags=normalize_tags(payload.tags),
        metadata_=sanitized_meta,
        embedding=None,
    )
    db.add(memory)
    if commit:
        await db.commit()
    else:
        await db.flush()
    await db.refresh(memory)
    return memory
