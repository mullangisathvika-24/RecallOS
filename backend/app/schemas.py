import re
from datetime import datetime
from enum import StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

_LOCAL_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class MemorySource(StrEnum):
    NOTE = "note"
    LINK = "link"
    VOICE = "voice"
    FILE = "file"


class MemoryCreate(BaseModel):
    content: str = Field(..., min_length=1, description="Primary text, URL, transcript, or file description")
    source: MemorySource = Field(default=MemorySource.NOTE, description="Origin type of the memory")
    tags: list[str] = Field(default_factory=list, description="Optional list of tags")
    metadata: dict[str, Any] = Field(default_factory=dict, description="Optional structured metadata")

    @field_validator("content")
    @classmethod
    def content_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("content must not be empty or whitespace")
        return stripped


class MemoryUpdate(BaseModel):
    content: str | None = Field(default=None, min_length=1)
    source: MemorySource | None = None
    tags: list[str] | None = None
    metadata: dict[str, Any] | None = None

    @field_validator("content")
    @classmethod
    def content_must_not_be_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        if not stripped:
            raise ValueError("content must not be empty or whitespace")
        return stripped


class MemoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    content: str
    source: MemorySource
    tags: list[str]
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias="metadata_")
    created_at: datetime
    updated_at: datetime


class MatchType(StrEnum):
    SEMANTIC = "semantic"
    LEXICAL = "lexical"
    HYBRID = "hybrid"


class MemorySearchQuery(BaseModel):
    query: str = Field(default="", description="Search query text")
    source: MemorySource | None = Field(default=None, description="Optional source filter")
    tags: list[str] | None = Field(default=None, description="Optional list of tags to filter by")
    limit: int = Field(default=10, ge=1, le=100, description="Maximum number of results to return")
    min_similarity: float | None = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Optional minimum cosine similarity threshold",
    )

    @field_validator("query")
    @classmethod
    def strip_query(cls, value: str) -> str:
        return value.strip()

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        cleaned = [tag.strip() for tag in value if tag and tag.strip()]
        return cleaned or None


class MemorySearchResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    memory: MemoryResponse
    score: float = Field(..., description="Similarity or lexical relevance score")
    match_type: MatchType = Field(..., description="Retrieval method that produced the match")


class RelationType(StrEnum):
    SHARED_TAGS = "shared_tags"
    SEMANTIC_SIMILARITY = "semantic_similarity"
    HYBRID = "hybrid"


class MemoryRelation(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    memory_id: UUID
    related_memory_id: UUID
    relation_type: RelationType
    score: float = Field(..., ge=0.0, le=1.0, description="Relationship strength score")
    shared_tags: list[str] = Field(default_factory=list)


class ContextCitation(BaseModel):
    id: UUID
    source: MemorySource
    score: float
    match_type: MatchType
    created_at: datetime


class PackedContextItem(BaseModel):
    citation: ContextCitation
    content: str
    tags: list[str] = Field(default_factory=list)
    truncated: bool = False


class PackedContext(BaseModel):
    items: list[PackedContextItem] = Field(default_factory=list)
    formatted_text: str = ""
    total_chars: int = 0
    truncated: bool = False


def _validate_local_date(value: str) -> str:
    cleaned = value.strip()
    if not _LOCAL_DATE_RE.match(cleaned):
        raise ValueError("local_date must be formatted as YYYY-MM-DD")
    datetime.strptime(cleaned, "%Y-%m-%d")
    return cleaned


class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped


class HabitToggleRequest(BaseModel):
    local_date: str = Field(..., description="Local calendar date in YYYY-MM-DD format")

    @field_validator("local_date")
    @classmethod
    def check_local_date(cls, value: str) -> str:
        return _validate_local_date(value)


class HabitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    streak: int
    last_completed_date: str | None = None
    created_at: datetime
    updated_at: datetime


class LessonCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("title must not be blank")
        return stripped


class LessonToggleRequest(BaseModel):
    local_date: str = Field(..., description="Local calendar date in YYYY-MM-DD format")

    @field_validator("local_date")
    @classmethod
    def check_local_date(cls, value: str) -> str:
        return _validate_local_date(value)


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    completed_dates: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
