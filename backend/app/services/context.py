from collections.abc import Sequence
from uuid import UUID

from ..schemas import (
    ContextCitation,
    MemorySearchResult,
    PackedContext,
    PackedContextItem,
)

DEFAULT_MAX_CHARS = 4000
DEFAULT_MAX_ITEMS = 10
_ELLIPSIS = "..."
_MIN_CONTENT_SNIPPET = 16


def _is_valid_positive_int(value: int | None) -> bool:
    return value is not None and not isinstance(value, bool) and isinstance(value, int) and value > 0


def _normalize_whitespace(text: str) -> str:
    return " ".join(text.split())


def _truncate_text(text: str, max_len: int) -> tuple[str, bool]:
    if len(text) <= max_len:
        return text, False
    if max_len <= len(_ELLIPSIS):
        return _ELLIPSIS[:max_len], True
    cutoff = max_len - len(_ELLIPSIS)
    truncated = text[:cutoff].rstrip()
    if " " in truncated:
        word_boundary = truncated.rsplit(" ", 1)[0]
        if len(word_boundary) >= cutoff // 2:
            truncated = word_boundary
    return f"{truncated}{_ELLIPSIS}", True


def _format_citation_prefix(index: int, citation: ContextCitation) -> str:
    date_str = citation.created_at.date().isoformat()
    return (
        f"[{index}] (id={citation.id}, source={citation.source.value}, "
        f"match={citation.match_type.value}, score={citation.score:.4f}, "
        f"created_at={date_str}) "
    )


def pack_context(
    results: Sequence[MemorySearchResult],
    *,
    max_chars: int = DEFAULT_MAX_CHARS,
    max_items: int = DEFAULT_MAX_ITEMS,
    max_item_chars: int | None = None,
) -> PackedContext:
    """Deduplicate, rank-order, and budget-pack retrieved memories for prompt grounding."""
    if not results:
        return PackedContext()

    if not _is_valid_positive_int(max_chars) or not _is_valid_positive_int(max_items):
        return PackedContext(truncated=True)

    sorted_results = sorted(results, key=lambda item: item.score, reverse=True)
    seen_ids: set[UUID] = set()
    packed_items: list[PackedContextItem] = []
    blocks: list[str] = []
    current_chars = 0
    overall_truncated = False

    valid_item_cap = max_item_chars if _is_valid_positive_int(max_item_chars) else None

    for result in sorted_results:
        memory = result.memory
        if memory.id in seen_ids:
            continue
        seen_ids.add(memory.id)

        if len(packed_items) >= max_items:
            overall_truncated = True
            break

        content = _normalize_whitespace(memory.content)
        if not content:
            continue

        item_truncated = False
        if valid_item_cap is not None:
            content, item_truncated = _truncate_text(content, valid_item_cap)
            if item_truncated:
                overall_truncated = True

        citation = ContextCitation(
            id=memory.id,
            source=memory.source,
            score=float(result.score),
            match_type=result.match_type,
            created_at=memory.created_at,
        )
        prefix = _format_citation_prefix(len(packed_items) + 1, citation)
        sep_len = 2 if blocks else 0
        remaining = max_chars - current_chars - sep_len

        if remaining < len(prefix) + _MIN_CONTENT_SNIPPET:
            overall_truncated = True
            break

        available_for_content = remaining - len(prefix)
        if len(content) > available_for_content:
            content, budget_truncated = _truncate_text(content, available_for_content)
            item_truncated = item_truncated or budget_truncated
            overall_truncated = True

        block = f"{prefix}{content}"
        blocks.append(block)
        current_chars += sep_len + len(block)
        packed_items.append(
            PackedContextItem(
                citation=citation,
                content=content,
                tags=list(memory.tags),
                truncated=item_truncated,
            )
        )

        if item_truncated and len(content) == available_for_content:
            break

    formatted_text = "\n\n".join(blocks)
    return PackedContext(
        items=packed_items,
        formatted_text=formatted_text,
        total_chars=len(formatted_text),
        truncated=overall_truncated,
    )
