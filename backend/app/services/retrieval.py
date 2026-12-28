from collections.abc import Sequence
from typing import Any

from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Memory
from ..schemas import MatchType, MemoryResponse, MemorySearchResult, MemorySource
from .embeddings import EMBEDDING_DIMENSIONS

DEFAULT_LIMIT = 10
MAX_LIMIT = 100
DEFAULT_RRF_K = 60


def _normalize_limit(limit: int) -> int:
    if isinstance(limit, bool) or not isinstance(limit, int) or limit <= 0:
        return 0
    return min(limit, MAX_LIMIT)


def _normalize_tags(tags: Sequence[str] | None) -> list[str]:
    if not tags:
        return []
    seen: set[str] = set()
    normalized: list[str] = []
    for raw_tag in tags:
        tag = raw_tag.strip()
        if tag and tag not in seen:
            seen.add(tag)
            normalized.append(tag)
    return normalized


def _build_filter_conditions(
    source: MemorySource | str | None,
    tags: Sequence[str] | None,
    owner_id: str | None = None,
) -> list[Any]:
    conditions: list[Any] = []
    if source is not None:
        source_value = source.value if isinstance(source, MemorySource) else str(source).strip()
        if source_value:
            conditions.append(Memory.source == source_value)

    normalized_tags = _normalize_tags(tags)
    if normalized_tags:
        conditions.append(Memory.tags.contains(normalized_tags))

    if owner_id is not None:
        conditions.append(Memory.metadata_.contains({"owner_id": owner_id}))

    return conditions


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _to_search_result(
    memory: Memory,
    score: float,
    match_type: MatchType,
) -> MemorySearchResult:
    return MemorySearchResult(
        memory=MemoryResponse.model_validate(memory),
        score=float(score),
        match_type=match_type,
    )


async def search_semantic(
    db: AsyncSession,
    query_embedding: Sequence[float] | None,
    *,
    limit: int = DEFAULT_LIMIT,
    source: MemorySource | str | None = None,
    tags: Sequence[str] | None = None,
    min_similarity: float | None = None,
    owner_id: str | None = None,
) -> list[MemorySearchResult]:
    """Retrieve memories ordered by pgvector cosine similarity (<=>)."""
    effective_limit = _normalize_limit(limit)
    if effective_limit == 0 or query_embedding is None:
        return []

    vector = [float(value) for value in query_embedding]
    if not vector:
        return []
    if len(vector) != EMBEDDING_DIMENSIONS:
        raise ValueError(
            f"Expected {EMBEDDING_DIMENSIONS}-dim query embedding, got {len(vector)}"
        )

    distance_expr = Memory.embedding.cosine_distance(vector)
    similarity_expr = (1.0 - distance_expr).label("similarity")

    conditions: list[Any] = [
        Memory.embedding.is_not(None),
        *_build_filter_conditions(source, tags, owner_id=owner_id),
    ]
    if min_similarity is not None:
        conditions.append(distance_expr <= (1.0 - float(min_similarity)))

    stmt = (
        select(Memory, similarity_expr)
        .where(*conditions)
        .order_by(distance_expr.asc(), Memory.created_at.desc())
        .limit(effective_limit)
    )
    rows = (await db.execute(stmt)).all()
    return [
        _to_search_result(
            memory,
            max(-1.0, min(1.0, float(similarity))),
            MatchType.SEMANTIC,
        )
        for memory, similarity in rows
    ]


async def search_lexical(
    db: AsyncSession,
    query: str | None,
    *,
    limit: int = DEFAULT_LIMIT,
    source: MemorySource | str | None = None,
    tags: Sequence[str] | None = None,
    owner_id: str | None = None,
) -> list[MemorySearchResult]:
    """Retrieve memories using PostgreSQL FTS + ILIKE fallback and tag/source filters."""
    effective_limit = _normalize_limit(limit)
    if effective_limit == 0:
        return []

    cleaned_query = (query or "").strip()
    filter_conditions = _build_filter_conditions(source, tags, owner_id=owner_id)

    if not cleaned_query:
        if not filter_conditions:
            return []
        stmt = (
            select(Memory)
            .where(*filter_conditions)
            .order_by(Memory.created_at.desc())
            .limit(effective_limit)
        )
        memories = (await db.execute(stmt)).scalars().all()
        return [
            _to_search_result(memory, 1.0, MatchType.LEXICAL)
            for memory in memories
        ]

    ts_vector = func.to_tsvector("english", Memory.content)
    ts_query = func.plainto_tsquery("english", cleaned_query)
    fts_match = ts_vector.op("@@")(ts_query)

    escaped_query = _escape_like(cleaned_query)
    ilike_match = Memory.content.ilike(f"%{escaped_query}%", escape="\\")

    fts_rank = func.coalesce(func.ts_rank(ts_vector, ts_query), 0.0)
    ilike_boost = case((ilike_match, 0.25), else_=0.0)
    score_expr = (fts_rank + ilike_boost).label("lexical_score")

    stmt = (
        select(Memory, score_expr)
        .where(or_(fts_match, ilike_match), *filter_conditions)
        .order_by(score_expr.desc(), Memory.created_at.desc())
        .limit(effective_limit)
    )
    rows = (await db.execute(stmt)).all()
    return [
        _to_search_result(memory, float(score), MatchType.LEXICAL)
        for memory, score in rows
    ]


async def search_hybrid(
    db: AsyncSession,
    query: str | None,
    *,
    query_embedding: Sequence[float] | None = None,
    limit: int = DEFAULT_LIMIT,
    source: MemorySource | str | None = None,
    tags: Sequence[str] | None = None,
    min_similarity: float | None = None,
    rrf_k: int = DEFAULT_RRF_K,
    owner_id: str | None = None,
) -> list[MemorySearchResult]:
    """Combine semantic and lexical retrieval using Reciprocal Rank Fusion (RRF)."""
    effective_limit = _normalize_limit(limit)
    if effective_limit == 0:
        return []
    if isinstance(rrf_k, bool) or not isinstance(rrf_k, int) or rrf_k <= 0:
        return []

    cleaned_query = (query or "").strip()
    has_embedding = query_embedding is not None and len(query_embedding) > 0
    candidate_limit = min(MAX_LIMIT, effective_limit * 2)

    semantic_results: list[MemorySearchResult] = []
    if has_embedding:
        semantic_results = await search_semantic(
            db,
            query_embedding,
            limit=candidate_limit,
            source=source,
            tags=tags,
            min_similarity=min_similarity,
            owner_id=owner_id,
        )

    lexical_results: list[MemorySearchResult] = []
    if cleaned_query or not has_embedding:
        lexical_results = await search_lexical(
            db,
            cleaned_query,
            limit=candidate_limit,
            source=source,
            tags=tags,
            owner_id=owner_id,
        )

    rrf_scores: dict[Any, float] = {}
    memories_by_id: dict[Any, MemoryResponse] = {}

    for result_list in (semantic_results, lexical_results):
        for rank, item in enumerate(result_list, start=1):
            memory_id = item.memory.id
            rrf_scores[memory_id] = rrf_scores.get(memory_id, 0.0) + (1.0 / (rrf_k + rank))
            if memory_id not in memories_by_id:
                memories_by_id[memory_id] = item.memory

    ranked_ids = sorted(
        rrf_scores.keys(),
        key=lambda mid: (rrf_scores[mid], memories_by_id[mid].created_at),
        reverse=True,
    )[:effective_limit]

    return [
        MemorySearchResult(
            memory=memories_by_id[mid],
            score=rrf_scores[mid],
            match_type=MatchType.HYBRID,
        )
        for mid in ranked_ids
    ]
