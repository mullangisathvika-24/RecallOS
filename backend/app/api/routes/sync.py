from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import enforce_rate_limit, get_optional_owner_id, require_api_key
from app.db import get_db
from app.models import Memory
from app.schemas import MemoryResponse, MemorySource
from app.services.worker import process_pending_embeddings

router = APIRouter(
    prefix="/sync",
    tags=["sync"],
    dependencies=[Depends(require_api_key), Depends(enforce_rate_limit)],
)


class EmbeddingDrainResponse(BaseModel):
    processed: int
    completed: int
    retried: int
    failed: int


class SyncChangesResponse(BaseModel):
    items: list[MemoryResponse]
    next_cursor: datetime | None = None
    has_more: bool = False


@router.post(
    "/embeddings/drain",
    response_model=EmbeddingDrainResponse,
    status_code=status.HTTP_200_OK,
    summary="Drain pending embedding jobs",
)
async def drain_embedding_queue(
    batch_size: int = Query(default=10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
) -> EmbeddingDrainResponse:
    jobs = await process_pending_embeddings(db, batch_size=batch_size)
    return EmbeddingDrainResponse(
        processed=len(jobs),
        completed=sum(1 for job in jobs if job.status == "completed"),
        retried=sum(1 for job in jobs if job.status == "pending"),
        failed=sum(1 for job in jobs if job.status == "failed"),
    )


@router.get(
    "/changes",
    response_model=SyncChangesResponse,
    status_code=status.HTTP_200_OK,
    summary="Fetch incremental memory changes",
)
async def get_sync_changes(
    since: datetime | None = Query(
        default=None,
        description="ISO-8601 cursor; returns memories updated after this timestamp",
    ),
    limit: int = Query(default=50, ge=1, le=200),
    source: MemorySource | None = Query(default=None),
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> SyncChangesResponse:
    conditions = []
    if since is not None:
        normalized_since = (
            since.replace(tzinfo=timezone.utc) if since.tzinfo is None else since
        )
        conditions.append(Memory.updated_at > normalized_since)
    else:
        normalized_since = None

    if source is not None:
        conditions.append(Memory.source == source.value)
    if owner_id is not None:
        conditions.append(Memory.metadata_.contains({"owner_id": owner_id}))

    stmt = (
        select(Memory)
        .where(*conditions)
        .order_by(Memory.updated_at.asc(), Memory.id.asc())
        .limit(limit + 1)
    )
    rows = list((await db.execute(stmt)).scalars().all())
    has_more = len(rows) > limit
    page = rows[:limit]

    next_cursor = page[-1].updated_at if page else normalized_since
    return SyncChangesResponse(
        items=[MemoryResponse.model_validate(memory) for memory in page],
        next_cursor=next_cursor,
        has_more=has_more,
    )
