from datetime import datetime, timezone
from pathlib import PurePath
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import enforce_rate_limit, get_optional_owner_id, require_api_key
from app.db import get_db
from app.models import Memory
from app.schemas import (
    MatchType,
    MemoryCreate,
    MemoryRelation,
    MemoryResponse,
    MemorySearchQuery,
    MemorySearchResult,
    MemorySource,
    MemoryUpdate,
    PackedContext,
)
from app.services.context import pack_context as build_packed_context
from app.services.embeddings import (
    EmbeddingError,
    embed_text,
    generate_grounded_answer,
    transcribe_audio,
)
from app.services.graph import find_related_memories
from app.services.ingestion import normalize_tags, sanitize_metadata
from app.services.pipeline import process_memory_ingestion
from app.services.retrieval import (
    _build_filter_conditions,
    search_hybrid,
    search_lexical,
    search_semantic,
)

router = APIRouter(
    prefix="/memories",
    tags=["memories"],
    dependencies=[Depends(require_api_key), Depends(enforce_rate_limit)],
)


class MemorySearchRequest(MemorySearchQuery):
    mode: MatchType = Field(
        default=MatchType.HYBRID,
        description="Retrieval mode: semantic, lexical, or hybrid",
    )
    pack_context: bool = Field(
        default=False,
        description="Whether to include budget-packed context",
    )


class MemorySearchResponse(BaseModel):
    results: list[MemorySearchResult]
    packed_context: PackedContext | None = None


class MemoryAskRequest(MemorySearchQuery):
    query: str = Field(..., min_length=1, description="Question to answer from memories")
    mode: MatchType = Field(
        default=MatchType.HYBRID,
        description="Retrieval mode: semantic, lexical, or hybrid",
    )


class MemoryAskResponse(BaseModel):
    answer: str
    sources: list[MemorySearchResult]


class MemoryTranscribeResponse(BaseModel):
    text: str


MAX_AUDIO_BYTES = 15 * 1024 * 1024
_AUDIO_EXT_MIME = {
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".webm": "audio/webm",
    ".ogg": "audio/ogg",
    ".aac": "audio/aac",
}


def _resolve_audio_mime_type(file: UploadFile) -> str:
    raw_type = (file.content_type or "").split(";")[0].strip().lower()
    if raw_type.startswith("audio/"):
        return raw_type
    if raw_type in ("", "application/octet-stream") and file.filename:
        ext = PurePath(file.filename).suffix.lower()
        if ext in _AUDIO_EXT_MIME:
            return _AUDIO_EXT_MIME[ext]
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="Unsupported audio content type",
    )


async def _execute_search(
    db: AsyncSession,
    *,
    query: str,
    mode: MatchType,
    limit: int,
    source: MemorySource | None,
    tags: list[str] | None,
    min_similarity: float | None,
    owner_id: str | None,
) -> list[MemorySearchResult]:
    query_embedding: list[float] | None = None

    if mode in (MatchType.SEMANTIC, MatchType.HYBRID) and query:
        try:
            query_embedding = await embed_text(query)
        except EmbeddingError as exc:
            if mode == MatchType.SEMANTIC:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail=str(exc),
                ) from exc

    if mode == MatchType.SEMANTIC:
        return await search_semantic(
            db,
            query_embedding,
            limit=limit,
            source=source,
            tags=tags,
            min_similarity=min_similarity,
            owner_id=owner_id,
        )
    if mode == MatchType.LEXICAL:
        return await search_lexical(
            db,
            query,
            limit=limit,
            source=source,
            tags=tags,
            owner_id=owner_id,
        )
    return await search_hybrid(
        db,
        query,
        query_embedding=query_embedding,
        limit=limit,
        source=source,
        tags=tags,
        min_similarity=min_similarity,
        owner_id=owner_id,
    )


async def _get_memory_or_404(
    db: AsyncSession,
    memory_id: UUID,
    owner_id: str | None = None,
) -> Memory:
    memory = await db.get(Memory, memory_id)
    if memory is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Memory not found",
        )
    if owner_id is not None:
        memory_owner = memory.metadata_.get("owner_id")
        if memory_owner is not None and memory_owner != owner_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Memory not found",
            )
    return memory


@router.post(
    "",
    response_model=MemoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a memory",
)
async def create_memory(
    payload: MemoryCreate,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> MemoryResponse:
    if owner_id is not None and "owner_id" not in payload.metadata:
        payload = payload.model_copy(
            update={"metadata": {**payload.metadata, "owner_id": owner_id}}
        )
    try:
        result = await process_memory_ingestion(db, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    return MemoryResponse.model_validate(result.memory)


@router.get(
    "",
    response_model=list[MemoryResponse],
    status_code=status.HTTP_200_OK,
    summary="List memories",
)
async def list_memories(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    source: MemorySource | None = Query(default=None),
    tags: list[str] | None = Query(default=None),
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> list[MemoryResponse]:
    conditions = _build_filter_conditions(source, tags)
    if owner_id is not None:
        conditions.append(Memory.metadata_.contains({"owner_id": owner_id}))
    stmt = (
        select(Memory)
        .where(*conditions)
        .order_by(Memory.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    memories = (await db.execute(stmt)).scalars().all()
    return [MemoryResponse.model_validate(memory) for memory in memories]


@router.post(
    "/search",
    response_model=MemorySearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Search memories",
)
async def search_memories(
    payload: MemorySearchRequest,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> MemorySearchResponse:
    results = await _execute_search(
        db,
        query=payload.query,
        mode=payload.mode,
        limit=payload.limit,
        source=payload.source,
        tags=payload.tags,
        min_similarity=payload.min_similarity,
        owner_id=owner_id,
    )
    packed = build_packed_context(results) if payload.pack_context else None
    return MemorySearchResponse(results=results, packed_context=packed)


@router.post(
    "/ask",
    response_model=MemoryAskResponse,
    status_code=status.HTTP_200_OK,
    summary="Answer a question from retrieved memories",
)
async def ask_memories(
    payload: MemoryAskRequest,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> MemoryAskResponse:
    question = payload.query.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Query must not be empty",
        )

    results = await _execute_search(
        db,
        query=question,
        mode=payload.mode,
        limit=payload.limit,
        source=payload.source,
        tags=payload.tags,
        min_similarity=payload.min_similarity,
        owner_id=owner_id,
    )
    packed = build_packed_context(results)
    if not packed.items or not packed.formatted_text.strip():
        return MemoryAskResponse(
            answer="No matching memories were found to answer this question.",
            sources=[],
        )

    try:
        answer = await generate_grounded_answer(question, packed.formatted_text)
    except EmbeddingError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return MemoryAskResponse(answer=answer, sources=results)


@router.post(
    "/transcribe",
    response_model=MemoryTranscribeResponse,
    status_code=status.HTTP_200_OK,
    summary="Transcribe an audio recording",
)
async def transcribe_memory_audio(
    file: UploadFile = File(...),
    _owner_id: str | None = Depends(get_optional_owner_id),
) -> MemoryTranscribeResponse:
    mime_type = _resolve_audio_mime_type(file)
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Audio file must not be empty",
        )
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Audio file exceeds 15 MB limit",
        )

    try:
        text = await transcribe_audio(audio_bytes, mime_type)
    except EmbeddingError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return MemoryTranscribeResponse(text=text)


@router.get(
    "/export",
    status_code=status.HTTP_200_OK,
    summary="Export owner-scoped memories as JSON or Markdown",
)
async def export_memories(
    format: Literal["json", "markdown"] = Query(default="json"),
    source: MemorySource | None = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000),
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
):
    conditions = _build_filter_conditions(source, None, owner_id=owner_id)
    stmt = (
        select(Memory)
        .where(*conditions)
        .order_by(Memory.created_at.desc())
        .limit(limit)
    )
    memories = (await db.execute(stmt)).scalars().all()
    items = [MemoryResponse.model_validate(m) for m in memories]

    if format == "markdown":
        lines = ["# RecallOS Memory Export", ""]
        for item in items:
            stamp = item.created_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
            tags = " ".join(f"#{t}" for t in item.tags)
            lines.append(f"## {stamp} ({item.source.value})")
            if tags:
                lines.append(tags)
            lines.append("")
            lines.append(item.content)
            lines.append("")
        return PlainTextResponse(
            content="\n".join(lines),
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="recallos-memories.md"'},
        )

    payload = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "count": len(items),
        "items": [item.model_dump(mode="json") for item in items],
    }
    return JSONResponse(
        content=payload,
        headers={"Content-Disposition": 'attachment; filename="recallos-memories.json"'},
    )


@router.get(
    "/{memory_id}",
    response_model=MemoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Get a memory by ID",
)
async def get_memory(
    memory_id: UUID,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> MemoryResponse:
    memory = await _get_memory_or_404(db, memory_id, owner_id=owner_id)
    return MemoryResponse.model_validate(memory)


@router.patch(
    "/{memory_id}",
    response_model=MemoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a memory",
)
async def update_memory(
    memory_id: UUID,
    payload: MemoryUpdate,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> MemoryResponse:
    memory = await _get_memory_or_404(db, memory_id, owner_id=owner_id)
    updates = payload.model_dump(exclude_unset=True)

    if "content" in updates and payload.content is not None:
        memory.content = payload.content
    if "source" in updates and payload.source is not None:
        memory.source = payload.source.value
    if "tags" in updates:
        memory.tags = normalize_tags(payload.tags)
    if "metadata" in updates:
        try:
            memory.metadata_ = sanitize_metadata(payload.metadata)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc

    await db.commit()
    await db.refresh(memory)
    return MemoryResponse.model_validate(memory)


@router.delete(
    "/{memory_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a memory",
)
async def delete_memory(
    memory_id: UUID,
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> Response:
    memory = await _get_memory_or_404(db, memory_id, owner_id=owner_id)
    await db.delete(memory)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{memory_id}/related",
    response_model=list[MemoryRelation],
    status_code=status.HTTP_200_OK,
    summary="Find related memories",
)
async def get_related_memories(
    memory_id: UUID,
    limit: int = Query(default=5, ge=1, le=50),
    min_similarity: float = Query(default=0.5, ge=0.0, le=1.0),
    owner_id: str | None = Depends(get_optional_owner_id),
    db: AsyncSession = Depends(get_db),
) -> list[MemoryRelation]:
    await _get_memory_or_404(db, memory_id, owner_id=owner_id)
    return await find_related_memories(
        db,
        memory_id,
        limit=limit,
        min_similarity=min_similarity,
        owner_id=owner_id,
    )
