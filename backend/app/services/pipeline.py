from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Memory
from app.schemas import MemoryCreate
from app.services.chunking import chunk_text
from app.services.embeddings import EMBEDDING_DIMENSIONS, EmbeddingError, embed_batch
from app.services.ingestion import (
    compute_content_hash,
    find_memory_by_hash,
    ingest_memory,
)
from app.services.normalizers import normalize_memory_payload


@dataclass(slots=True)
class IngestionResult:
    memory: Memory
    deduplicated: bool
    embedding_status: str
    queued_job_id: UUID | None = None


def _average_vectors(vectors: list[list[float]]) -> list[float]:
    if len(vectors) == 1:
        return vectors[0]
    count = len(vectors)
    return [
        sum(vec[i] for vec in vectors) / count
        for i in range(EMBEDDING_DIMENSIONS)
    ]


async def generate_memory_embedding(content: str) -> tuple[list[float], int]:
    """Chunk content, embed chunks via embed_batch, and average into a 768-dim vector."""
    chunks = chunk_text(content)
    if not chunks:
        return [], 0
    vectors = await embed_batch(chunks)
    return _average_vectors(vectors), len(chunks)


async def process_memory_ingestion(
    db: AsyncSession,
    payload: MemoryCreate,
    *,
    generate_embeddings: bool = True,
    enqueue_on_defer: bool = True,
    commit: bool = True,
) -> IngestionResult:
    """Run normalized, deduplicated memory ingestion, embedding, and optional retry queueing."""
    normalized_payload = normalize_memory_payload(payload)
    content_hash = compute_content_hash(normalized_payload.content, normalized_payload.source)
    existing = await find_memory_by_hash(db, content_hash)
    if existing is not None:
        status = str(
            existing.metadata_.get(
                "embedding_status",
                "ok" if existing.embedding is not None else "skipped",
            )
        )
        return IngestionResult(
            memory=existing,
            deduplicated=True,
            embedding_status=status,
        )

    memory = await ingest_memory(db, normalized_payload, commit=False)
    queued_job_id: UUID | None = None

    if not generate_embeddings:
        memory.metadata_ = {**memory.metadata_, "embedding_status": "skipped"}
        if enqueue_on_defer and chunk_text(memory.content):
            from app.services.worker import enqueue_embedding_job

            job = await enqueue_embedding_job(db, memory.id, commit=False)
            queued_job_id = job.id
    else:
        try:
            vector, chunk_count = await generate_memory_embedding(memory.content)
            if chunk_count == 0:
                memory.metadata_ = {**memory.metadata_, "embedding_status": "skipped"}
            else:
                memory.embedding = vector
                memory.metadata_ = {
                    **memory.metadata_,
                    "embedding_status": "ok",
                    "chunk_count": chunk_count,
                }
        except EmbeddingError as exc:
            memory.embedding = None
            memory.metadata_ = {
                **memory.metadata_,
                "embedding_status": "failed",
                "embedding_error": str(exc)[:200],
            }
            if enqueue_on_defer:
                from app.services.worker import enqueue_embedding_job

                job = await enqueue_embedding_job(db, memory.id, commit=False)
                queued_job_id = job.id

    if commit:
        await db.commit()
    else:
        await db.flush()
    await db.refresh(memory)

    return IngestionResult(
        memory=memory,
        deduplicated=False,
        embedding_status=str(memory.metadata_["embedding_status"]),
        queued_job_id=queued_job_id,
    )
