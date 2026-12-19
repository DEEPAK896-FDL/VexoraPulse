from __future__ import annotations

import time
from collections import defaultdict, deque
from typing import Any

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings

_bearer = HTTPBearer(auto_error=False)

# In-memory sliding-window rate limiter (per client IP + route key)
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def rate_limit(route_key: str, max_requests: int = 20, window_sec: int = 60):
    def _dep(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        bucket_key = f"{route_key}:{client_ip}"
        now = time.monotonic()
        bucket = _RATE_BUCKETS[bucket_key]
        while bucket and now - bucket[0] > window_sec:
            bucket.popleft()
        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Try again shortly.",
            )
        bucket.append(now)

    return _dep


def verify_write_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, Any]:
    """
    Verifies Supabase JWT on write endpoints when SUPABASE_JWT_SECRET is configured.
    In dev mode (secret unset), allows requests cleanly with a dev-mode operator claim.
    Never logs tokens.
    """
    if not settings.supabase_jwt_secret:
        return {"sub": "dev-operator", "role": "control_room", "mode": "dev-open"}

    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token.",
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        return payload
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )
