from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from fastapi import Request

def get_client_ip(request: Request) -> str:
    """Extract IP accurately if behind a proxy."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return get_remote_address(request)

# Disable headers to prevent exposing internal rate limit implementation details
limiter = Limiter(key_func=get_client_ip, headers_enabled=False)
