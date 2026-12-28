from collections import defaultdict, deque
import hmac
import math
import os
import time

from fastapi import Header, HTTPException, Request, status

DEFAULT_RATE_LIMIT_REQUESTS = 60
DEFAULT_RATE_LIMIT_WINDOW_SECONDS = 60


def _get_configured_api_key() -> str:
    return os.getenv("RECALLOS_API_KEY", "").strip()


def _get_api_key_owner_map() -> dict[str, str]:
    """Parse RECALLOS_API_KEYS='key1:owner1,key2:owner2' into a lookup dict."""
    raw = os.getenv("RECALLOS_API_KEYS", "").strip()
    mapping: dict[str, str] = {}
    if not raw:
        return mapping
    for entry in raw.split(","):
        item = entry.strip()
        if ":" not in item:
            continue
        key, owner = item.split(":", 1)
        key = key.strip()
        owner = owner.strip()
        if key and owner:
            mapping[key] = owner
    return mapping


def _extract_provided_api_key(
    x_api_key: str | None,
    authorization: str | None,
) -> str:
    provided = (x_api_key or "").strip()
    if not provided and authorization:
        scheme, _, token = authorization.partition(" ")
        if scheme.lower() == "bearer":
            provided = token.strip()
    return provided


def _get_rate_limit_config() -> tuple[int, int]:
    raw_limit = os.getenv("RECALLOS_RATE_LIMIT_REQUESTS", str(DEFAULT_RATE_LIMIT_REQUESTS))
    raw_window = os.getenv(
        "RECALLOS_RATE_LIMIT_WINDOW_SECONDS",
        str(DEFAULT_RATE_LIMIT_WINDOW_SECONDS),
    )
    try:
        max_requests = int(raw_limit)
    except ValueError:
        max_requests = DEFAULT_RATE_LIMIT_REQUESTS
    try:
        window_seconds = int(raw_window)
    except ValueError:
        window_seconds = DEFAULT_RATE_LIMIT_WINDOW_SECONDS
    return max_requests, max(1, window_seconds)


class SlidingWindowRateLimiter:
    """In-memory per-client sliding window rate limiter."""

    def __init__(self) -> None:
        self._requests: dict[str, deque[float]] = defaultdict(deque)

    def check(self, client_key: str, *, max_requests: int, window_seconds: int) -> int | None:
        if max_requests <= 0:
            return None

        now = time.monotonic()
        cutoff = now - window_seconds
        timestamps = self._requests[client_key]

        while timestamps and timestamps[0] <= cutoff:
            timestamps.popleft()

        if len(timestamps) >= max_requests:
            retry_after = max(1, math.ceil(window_seconds - (now - timestamps[0])))
            return retry_after

        timestamps.append(now)
        return None

    def reset(self) -> None:
        self._requests.clear()


rate_limiter = SlidingWindowRateLimiter()


def resolve_client_id(
    request: Request,
    x_owner_id: str | None = Header(default=None),
    x_client_id: str | None = Header(default=None),
) -> str:
    for candidate in (x_owner_id, x_client_id):
        if candidate and candidate.strip():
            return candidate.strip()
    if request.client and request.client.host:
        return request.client.host
    return "local"


def get_owner_id(
    x_api_key: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
    x_owner_id: str | None = Header(default=None),
) -> str | None:
    """Derive owner identity server-side from the authenticated API key.

    Client-supplied X-Owner-Id is only used when RECALLOS_TRUST_CLIENT_OWNER_HEADER=true
    is explicitly enabled for local development.
    """
    provided = _extract_provided_api_key(x_api_key, authorization)
    key_map = _get_api_key_owner_map()
    if provided and key_map:
        for configured_key, mapped_owner in key_map.items():
            if hmac.compare_digest(provided, configured_key):
                return mapped_owner

    configured_owner = os.getenv("RECALLOS_OWNER_ID", "").strip()
    if configured_owner:
        return configured_owner

    trust_header = os.getenv("RECALLOS_TRUST_CLIENT_OWNER_HEADER", "").strip().lower() in (
        "1",
        "true",
        "yes",
    )
    if trust_header and x_owner_id and x_owner_id.strip():
        return x_owner_id.strip()

    expected = _get_configured_api_key()
    if expected:
        return "default"
    return None


get_optional_owner_id = get_owner_id


async def require_api_key(
    x_api_key: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
) -> None:
    expected = _get_configured_api_key()
    key_map = _get_api_key_owner_map()
    if not expected and not key_map:
        return

    provided = _extract_provided_api_key(x_api_key, authorization)
    if provided:
        if expected and hmac.compare_digest(provided, expected):
            return
        for configured_key in key_map:
            if hmac.compare_digest(provided, configured_key):
                return

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or missing API key",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def enforce_rate_limit(
    request: Request,
    x_owner_id: str | None = Header(default=None),
    x_client_id: str | None = Header(default=None),
) -> None:
    max_requests, window_seconds = _get_rate_limit_config()
    client_key = resolve_client_id(
        request,
        x_owner_id=x_owner_id,
        x_client_id=x_client_id,
    )
    retry_after = rate_limiter.check(
        client_key,
        max_requests=max_requests,
        window_seconds=window_seconds,
    )
    if retry_after is not None:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded",
            headers={"Retry-After": str(retry_after)},
        )
