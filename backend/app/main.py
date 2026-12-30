"""StegoVault Backend Application Entrypoint."""

from contextlib import asynccontextmanager
from urllib.parse import urlparse

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from starlette.middleware.base import BaseHTTPMiddleware

from app.api import api_router
from app.core.config import settings
from app.core.database import init_db
from app.core.rate_limit import limiter

STATE_CHANGING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Validate runtime security configuration and initialize database tables on startup."""
    settings.validate_runtime_security()
    init_db()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Secure Image Steganography and Steganalysis REST API with AES-256-GCM encryption.",
    version=settings.VERSION,
    docs_url="/docs" if settings.ENABLE_API_DOCS else None,
    redoc_url="/redoc" if settings.ENABLE_API_DOCS else None,
    openapi_url="/openapi.json" if settings.ENABLE_API_DOCS else None,
    lifespan=lifespan,
)

app.state.limiter = limiter


# Single authoritative exception handler for HTTP 429 rate-limit exceeded
@app.exception_handler(RateLimitExceeded)
async def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    if "auth/login" in request.url.path or "auth/register" in request.url.path:
        from app.core.database import SessionLocal
        from app.services.audit import AuditService

        db = SessionLocal()
        try:
            AuditService.log_action(
                db=db,
                user_id=None,
                action="RATE_LIMITED_LOGIN" if "login" in request.url.path else "RATE_LIMITED_REGISTER",
                status="FAILURE",
                request=request,
            )
        except Exception:
            pass
        finally:
            db.close()

    headers = {}
    if hasattr(exc, "retry_after") and exc.retry_after is not None:
        headers["Retry-After"] = str(exc.retry_after)

    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Please try again later."},
        headers=headers,
    )


def _extract_origin_from_referer(referer: str) -> str:
    parsed = urlparse(referer)
    if parsed.scheme and parsed.netloc:
        return f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
    return ""


class CSRFOriginMiddleware(BaseHTTPMiddleware):
    """Defense-in-depth Origin/Referer verification for cookie-authenticated mutations."""

    async def dispatch(self, request: Request, call_next):
        if (
            settings.CSRF_PROTECTION_ENABLED
            and request.method in STATE_CHANGING_METHODS
            and settings.COOKIE_NAME in request.cookies
            and not request.headers.get("Authorization")
        ):
            origin = request.headers.get("Origin")
            referer = request.headers.get("Referer")
            allowed = {o.rstrip("/") for o in settings.CORS_ORIGINS}

            candidate = None
            if origin:
                candidate = origin.strip().rstrip("/")
            elif referer:
                candidate = _extract_origin_from_referer(referer)

            if candidate is not None and candidate not in allowed:
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "CSRF validation failed: untrusted request origin."},
                )

        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        if request.url.path.startswith("/api/auth") or request.url.path.startswith("/api/stego"):
            response.headers["Cache-Control"] = "no-store"
        if settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


app.add_middleware(CSRFOriginMiddleware)
app.add_middleware(SecurityHeadersMiddleware)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


# Global unhandled exception handler to prevent leaking stack traces
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred while processing the request."},
    )


# Include API Router (/api/health, /api/auth/*, /api/stego/*, /api/audit/*)
app.include_router(api_router)


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint for basic verification."""
    info = {
        "name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
    }
    if settings.ENABLE_API_DOCS:
        info["docs_url"] = "/docs"
    return info
