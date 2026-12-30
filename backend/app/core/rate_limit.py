"""Rate limiting and trusted client IP extraction for StegoVault."""

from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings


def get_client_ip(request: Request) -> str:
    """Extract client IP safely without allowing untrusted X-Forwarded-For spoofing.

    By default (TRUST_PROXY_HEADERS=False), always uses the direct TCP peer IP.
    When TRUST_PROXY_HEADERS=True and the direct peer is in TRUSTED_PROXIES
    (or '*' is configured for managed cloud load balancers), selects the
    right-most IP in X-Forwarded-For that is not itself a trusted proxy so
    client-prepended spoofed headers cannot bypass rate limits or forge audit logs.
    """
    direct_ip = get_remote_address(request) or "127.0.0.1"

    if not settings.TRUST_PROXY_HEADERS:
        return direct_ip[:45]

    trusted = set(settings.TRUSTED_PROXIES)
    if "*" not in trusted and direct_ip not in trusted:
        return direct_ip[:45]

    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        chain = [part.strip() for part in forwarded.split(",") if part.strip()]
        # Walk from right (closest to proxy) to left to skip trusted hops and
        # defeat client-prepended spoofed X-Forwarded-For values.
        for candidate in reversed(chain):
            if candidate not in trusted:
                return candidate[:45]
        if chain:
            return chain[0][:45]

    return direct_ip[:45]


# Disable headers to prevent exposing internal rate limit implementation details
limiter = Limiter(key_func=get_client_ip, headers_enabled=False)
