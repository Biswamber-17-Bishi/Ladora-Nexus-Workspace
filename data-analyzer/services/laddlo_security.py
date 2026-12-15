"""Internal access control for the Laddlo data workspace.

The browser never talks to this FastAPI service for Laddlo data. Express
proxies every request after JWT authentication and attaches:

- ``X-Ladora-User``     — the Mongo user id that owns the datasets.
- ``X-Ladora-Internal`` — a shared secret (optional in local dev).

When ``LADDLO_INTERNAL_SECRET`` is configured, requests missing or failing
the shared secret are rejected. This keeps the FastAPI port from becoming a
second, unauthenticated entry point in production.
"""

from __future__ import annotations

import hmac
import os

from fastapi import Header, HTTPException


def optional_owner(
    x_ladora_user: str | None = Header(default=None),
) -> str | None:
    """Read the caller id on shared legacy cleaning endpoints.

    The original Data Analyzer talks to these endpoints directly and does not
    send gateway headers, so the internal secret must not be required here.
    Laddlo still forwards the owner and gets owner-scoped access.
    """

    owner = (x_ladora_user or "").strip()

    return owner[:80] or None


def require_laddlo_access(
    x_ladora_user: str | None = Header(default=None),
    x_ladora_internal: str | None = Header(default=None),
) -> str | None:
    """Validate the internal gateway headers and return the owner id."""

    secret = os.environ.get("LADDLO_INTERNAL_SECRET", "").strip()

    if secret:
        supplied = (x_ladora_internal or "").strip()

        if not supplied or not hmac.compare_digest(supplied, secret):
            raise HTTPException(
                status_code=401,
                detail="Unauthorized data service request.",
            )

    owner = (x_ladora_user or "").strip()

    return owner[:80] or None
