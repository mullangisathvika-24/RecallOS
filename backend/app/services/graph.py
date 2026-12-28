from typing import Any
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Memory
from ..schemas import MemoryRelation, RelationType
from .retrieval import _normalize_limit, _normalize_tags

DEFAULT_GRAPH_LIMIT = 5
MAX_GRAPH_LIMIT = 50


async def find_related_memories(
    db: AsyncSession,
    memory_id: UUID,
    *,
    limit: int = DEFAULT_GRAPH_LIMIT,
    min_similarity: float = 0.5,
    owner_id: str | None = None,
) -> list[MemoryRelation]:
    """Find related memories via shared tags (GIN) and cosine similarity (<=>)."""
    effective_limit = min(_normalize_limit(limit), MAX_GRAPH_LIMIT)
    if effective_limit <= 0 or memory_id is None:
        return []

    source_memory = await db.get(Memory, memory_id)
    if source_memory is None:
        return []

    owner_conditions = (
        [Memory.metadata_.contains({"owner_id": owner_id})]
        if owner_id is not None
        else []
    )

    candidate_limit = min(MAX_GRAPH_LIMIT * 2, max(effective_limit * 3, 20))
    source_tags = _normalize_tags(source_memory.tags)
    source_tag_set = set(source_tags)

    tag_candidates: dict[UUID, tuple[Memory, list[str], float]] = {}
    if source_tags:
        tag_stmt = (
            select(Memory)
            .where(
                Memory.id != source_memory.id,
                or_(*[Memory.tags.contains([tag]) for tag in source_tags]),
                *owner_conditions,
            )
            .order_by(Memory.created_at.desc())
            .limit(candidate_limit)
        )
        tag_rows = (await db.execute(tag_stmt)).scalars().all()
        for candidate in tag_rows:
            candidate_tags = _normalize_tags(candidate.tags)
            candidate_tag_set = set(candidate_tags)
            overlap = [tag for tag in source_tags if tag in candidate_tag_set]
            if not overlap:
                continue
            union_size = len(source_tag_set | candidate_tag_set)
            tag_score = len(overlap) / union_size if union_size else 0.0
            tag_candidates[candidate.id] = (candidate, overlap, tag_score)

    sem_candidates: dict[UUID, tuple[Memory, float]] = {}
    if source_memory.embedding is not None:
        vector = [float(value) for value in source_memory.embedding]
        if vector:
            distance_expr = Memory.embedding.cosine_distance(vector)
            similarity_expr = (1.0 - distance_expr).label("similarity")
            sem_stmt = (
                select(Memory, similarity_expr)
                .where(
                    Memory.id != source_memory.id,
                    Memory.embedding.is_not(None),
                    distance_expr <= (1.0 - float(min_similarity)),
                    *owner_conditions,
                )
                .order_by(distance_expr.asc(), Memory.created_at.desc())
                .limit(candidate_limit)
            )
            sem_rows = (await db.execute(sem_stmt)).all()
            for candidate, similarity in sem_rows:
                sem_score = max(0.0, min(1.0, float(similarity)))
                sem_candidates[candidate.id] = (candidate, sem_score)

    all_ids = set(tag_candidates.keys()) | set(sem_candidates.keys())
    relations: list[tuple[MemoryRelation, Any]] = []

    for related_id in all_ids:
        tag_entry = tag_candidates.get(related_id)
        sem_entry = sem_candidates.get(related_id)

        if tag_entry is not None and sem_entry is not None:
            candidate, overlap, tag_score = tag_entry
            _, sem_score = sem_entry
            combined = min(
                1.0,
                max(sem_score, tag_score) + 0.2 * min(sem_score, tag_score),
            )
            relation_type = RelationType.HYBRID
        elif tag_entry is not None:
            candidate, overlap, tag_score = tag_entry
            combined = tag_score
            relation_type = RelationType.SHARED_TAGS
        else:
            assert sem_entry is not None
            candidate, sem_score = sem_entry
            overlap = []
            combined = sem_score
            relation_type = RelationType.SEMANTIC_SIMILARITY

        relations.append(
            (
                MemoryRelation(
                    memory_id=source_memory.id,
                    related_memory_id=candidate.id,
                    relation_type=relation_type,
                    score=float(combined),
                    shared_tags=overlap,
                ),
                candidate.created_at,
            )
        )

    relations.sort(key=lambda item: (item[0].score, item[1]), reverse=True)
    return [relation for relation, _ in relations[:effective_limit]]
