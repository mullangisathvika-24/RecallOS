from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import EmbeddingJob, Memory
from app.services.embeddings import EmbeddingError
from app.services.pipeline import generate_memory_embedding


async def enqueue_embedding_job(
    db: AsyncSession,
    memory_id: UUID,
    *,
    max_attempts: int = 3,
    commit: bool = True,
) -> EmbeddingJob:
    """Create or re-queue an EmbeddingJob for a memory record."""
    if max_attempts <= 0:
        raise ValueError("max_attempts must be positive")

    now = datetime.now(timezone.utc)
    stmt = select(EmbeddingJob).where(EmbeddingJob.memory_id == memory_id).limit(1)
    result = await db.execute(stmt)
    job = result.scalar_one_or_none()

    if job is None:
        job = EmbeddingJob(
            memory_id=memory_id,
            status="pending",
            attempts=0,
            max_attempts=max_attempts,
            next_retry_at=now,
        )
        db.add(job)
    elif job.status == "failed":
        job.status = "pending"
        job.attempts = 0
        job.max_attempts = max_attempts
        job.next_retry_at = now
        job.last_error = None

    if commit:
        await db.commit()
    else:
        await db.flush()
    await db.refresh(job)
    return job


async def process_pending_embeddings(
    db: AsyncSession,
    *,
    batch_size: int = 10,
    base_backoff_seconds: float = 5.0,
    commit: bool = True,
) -> list[EmbeddingJob]:
    """Claim due pending jobs with SKIP LOCKED and generate/persist embeddings."""
    now = datetime.now(timezone.utc)
    stmt = (
        select(EmbeddingJob)
        .where(
            EmbeddingJob.status == "pending",
            EmbeddingJob.next_retry_at <= now,
            EmbeddingJob.attempts < EmbeddingJob.max_attempts,
        )
        .order_by(EmbeddingJob.next_retry_at.asc(), EmbeddingJob.created_at.asc())
        .limit(batch_size)
        .with_for_update(skip_locked=True)
    )
    result = await db.execute(stmt)
    jobs = list(result.scalars().all())
    if not jobs:
        return []

    for job in jobs:
        job.status = "processing"
    await db.flush()

    for job in jobs:
        memory = await db.get(Memory, job.memory_id)
        if memory is None:
            job.attempts += 1
            job.status = "failed"
            job.last_error = "Memory record not found"
            continue

        try:
            vector, chunk_count = await generate_memory_embedding(memory.content)
            if chunk_count == 0:
                job.attempts += 1
                job.status = "failed"
                job.last_error = "Memory content is empty"
                memory.metadata_ = {
                    **memory.metadata_,
                    "embedding_status": "failed",
                    "embedding_error": job.last_error,
                }
                continue

            memory.embedding = vector
            updated_meta = {
                k: v for k, v in memory.metadata_.items() if k != "embedding_error"
            }
            updated_meta["embedding_status"] = "ok"
            updated_meta["chunk_count"] = chunk_count
            memory.metadata_ = updated_meta

            job.attempts += 1
            job.status = "completed"
            job.last_error = None
        except EmbeddingError as exc:
            job.attempts += 1
            job.last_error = str(exc)[:300]
            if job.attempts >= job.max_attempts:
                job.status = "failed"
                memory.metadata_ = {
                    **memory.metadata_,
                    "embedding_status": "failed",
                    "embedding_error": job.last_error[:200],
                }
            else:
                delay = base_backoff_seconds * (2 ** (job.attempts - 1))
                job.status = "pending"
                job.next_retry_at = datetime.now(timezone.utc) + timedelta(seconds=delay)

    if commit:
        await db.commit()
    else:
        await db.flush()

    for job in jobs:
        await db.refresh(job)
    return jobs
