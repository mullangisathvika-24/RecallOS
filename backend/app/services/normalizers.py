import re
from collections.abc import Callable
from pathlib import PurePath
from typing import Any
from urllib.parse import urlsplit, urlunsplit

from app.schemas import MemoryCreate, MemorySource

_MULTI_BLANK_LINES_RE = re.compile(r"\n{3,}")


def _clean_text(text: str) -> str:
    lines = [line.rstrip() for line in text.strip().splitlines()]
    return _MULTI_BLANK_LINES_RE.sub("\n\n", "\n".join(lines))


def _normalize_note(content: str, metadata: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    return _clean_text(content), metadata


def _normalize_link(content: str, metadata: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    cleaned_content = content.strip()
    raw_url = str(metadata.get("url") or "").strip()
    candidate = raw_url or cleaned_content

    parsed = urlsplit(candidate)
    if parsed.scheme and parsed.netloc:
        scheme = parsed.scheme.lower()
        netloc = parsed.netloc.lower()
        normalized_url = urlunsplit((scheme, netloc, parsed.path or "", parsed.query, ""))
        domain = netloc.split(":")[0].removeprefix("www.")
        metadata["url"] = normalized_url
        if domain:
            metadata["domain"] = domain
        if not raw_url:
            cleaned_content = normalized_url

    return cleaned_content, metadata


def _normalize_voice(content: str, metadata: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    cleaned_content = _clean_text(content)
    if "language" in metadata and isinstance(metadata["language"], str):
        lang = metadata["language"].strip().lower()
        if lang:
            metadata["language"] = lang
        else:
            metadata.pop("language", None)

    for key in ("duration", "duration_seconds"):
        if key in metadata and metadata[key] is not None:
            try:
                val = float(metadata[key])
                if val >= 0:
                    metadata[key] = val
            except (TypeError, ValueError):
                pass

    return cleaned_content, metadata


def _normalize_file(content: str, metadata: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    cleaned_content = _clean_text(content)

    if "filename" in metadata and isinstance(metadata["filename"], str):
        name = PurePath(metadata["filename"].strip()).name
        if name:
            metadata["filename"] = name
        else:
            metadata.pop("filename", None)

    mime_raw = metadata.pop("mime", None)
    if "mime_type" not in metadata and mime_raw is not None:
        metadata["mime_type"] = mime_raw
    if "mime_type" in metadata and isinstance(metadata["mime_type"], str):
        mime = metadata["mime_type"].strip().lower()
        if mime:
            metadata["mime_type"] = mime
        else:
            metadata.pop("mime_type", None)

    size_raw = metadata.pop("size", None)
    if "size_bytes" not in metadata and size_raw is not None:
        metadata["size_bytes"] = size_raw
    if "size_bytes" in metadata and metadata["size_bytes"] is not None:
        try:
            size_val = int(metadata["size_bytes"])
            if size_val >= 0:
                metadata["size_bytes"] = size_val
        except (TypeError, ValueError):
            pass

    return cleaned_content, metadata


_NORMALIZERS: dict[
    MemorySource, Callable[[str, dict[str, Any]], tuple[str, dict[str, Any]]]
] = {
    MemorySource.NOTE: _normalize_note,
    MemorySource.LINK: _normalize_link,
    MemorySource.VOICE: _normalize_voice,
    MemorySource.FILE: _normalize_file,
}


def normalize_memory_payload(payload: MemoryCreate) -> MemoryCreate:
    """Normalize content and source-specific metadata before persistence."""
    meta = dict(payload.metadata)
    normalizer = _NORMALIZERS.get(payload.source, _normalize_note)
    normalized_content, normalized_meta = normalizer(payload.content, meta)
    return MemoryCreate(
        content=normalized_content,
        source=payload.source,
        tags=payload.tags,
        metadata=normalized_meta,
    )
