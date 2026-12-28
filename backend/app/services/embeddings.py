import asyncio
import os
from typing import Any

import httpx
from dotenv import load_dotenv

load_dotenv()

EMBEDDING_DIMENSIONS = 768
DEFAULT_EMBEDDING_MODEL = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001")
_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
_TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}


class EmbeddingError(Exception):
    """Base exception for embedding generation failures."""


class MissingApiKeyError(EmbeddingError):
    """Raised when GEMINI_API_KEY is not configured."""


class EmptyTextError(EmbeddingError, ValueError):
    """Raised when empty or whitespace-only text is passed for embedding."""


class EmbeddingRequestError(EmbeddingError):
    """Raised when the Gemini API request fails, times out, or returns invalid data."""


def _resolve_api_key(api_key: str | None) -> str:
    key = (api_key if api_key is not None else os.getenv("GEMINI_API_KEY", "")).strip()
    if not key:
        raise MissingApiKeyError("GEMINI_API_KEY is not set in environment or .env")
    return key


def _extract_vector(entry: dict[str, Any]) -> list[float]:
    values = entry.get("values")
    if not isinstance(values, list) or len(values) != EMBEDDING_DIMENSIONS:
        actual = len(values) if isinstance(values, list) else type(values).__name__
        raise EmbeddingRequestError(
            f"Expected {EMBEDDING_DIMENSIONS}-dim embedding, got {actual}"
        )
    return [float(v) for v in values]


async def _post_with_retries(
    url: str,
    *,
    api_key: str,
    payload: dict[str, Any],
    timeout: float,
    max_retries: int = 2,
) -> dict[str, Any]:
    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
    last_error: Exception | None = None

    async with httpx.AsyncClient(timeout=timeout) as client:
        for attempt in range(max_retries + 1):
            try:
                response = await client.post(url, headers=headers, json=payload)
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = exc
                if attempt < max_retries:
                    await asyncio.sleep(0.5 * (2**attempt))
                    continue
                raise EmbeddingRequestError(
                    f"Gemini embedding request failed after {attempt + 1} attempts: {exc}"
                ) from exc

            if response.status_code in _TRANSIENT_STATUS_CODES and attempt < max_retries:
                await asyncio.sleep(0.5 * (2**attempt))
                continue

            if response.is_error:
                raise EmbeddingRequestError(
                    f"Gemini API error ({response.status_code}): {response.text[:300]}"
                )

            try:
                return response.json()
            except ValueError as exc:
                raise EmbeddingRequestError("Gemini API returned invalid JSON") from exc

    raise EmbeddingRequestError(f"Gemini embedding request failed: {last_error}")


async def embed_text(
    text: str,
    *,
    api_key: str | None = None,
    model: str | None = None,
    timeout: float = 15.0,
) -> list[float]:
    """Generate a 768-dimension Gemini embedding for a single non-empty text."""
    cleaned = text.strip()
    if not cleaned:
        raise EmptyTextError("Cannot embed empty or whitespace-only text")

    key = _resolve_api_key(api_key)
    model_name = (model or DEFAULT_EMBEDDING_MODEL).strip()
    url = f"{_GEMINI_API_BASE}/{model_name}:embedContent"
    payload = {
        "content": {"parts": [{"text": cleaned}]},
        "outputDimensionality": EMBEDDING_DIMENSIONS,
    }
    data = await _post_with_retries(url, api_key=key, payload=payload, timeout=timeout)
    embedding = data.get("embedding")
    if not isinstance(embedding, dict):
        raise EmbeddingRequestError("Gemini API response missing 'embedding' object")
    return _extract_vector(embedding)


async def embed_batch(
    texts: list[str],
    *,
    api_key: str | None = None,
    model: str | None = None,
    timeout: float = 30.0,
) -> list[list[float]]:
    """Generate 768-dimension Gemini embeddings for a list of non-empty texts."""
    if not texts:
        return []

    cleaned_texts: list[str] = []
    for idx, item in enumerate(texts):
        cleaned = item.strip()
        if not cleaned:
            raise EmptyTextError(f"Cannot embed empty text at batch index {idx}")
        cleaned_texts.append(cleaned)

    key = _resolve_api_key(api_key)
    model_name = (model or DEFAULT_EMBEDDING_MODEL).strip()
    url = f"{_GEMINI_API_BASE}/{model_name}:batchEmbedContents"
    payload = {
        "requests": [
            {
                "model": f"models/{model_name}",
                "content": {"parts": [{"text": item}]},
                "outputDimensionality": EMBEDDING_DIMENSIONS,
            }
            for item in cleaned_texts
        ]
    }
    data = await _post_with_retries(url, api_key=key, payload=payload, timeout=timeout)
    embeddings = data.get("embeddings")
    if not isinstance(embeddings, list) or len(embeddings) != len(cleaned_texts):
        raise EmbeddingRequestError("Gemini API batch response count mismatch")
    return [_extract_vector(entry) for entry in embeddings]
