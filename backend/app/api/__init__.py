"""API router combining all StegoVault endpoints."""

from fastapi import APIRouter

from app.api.endpoints import auth, health, stego, audit

api_router = APIRouter(prefix="/api")

api_router.include_router(auth.router)
api_router.include_router(health.router)
api_router.include_router(stego.router)
api_router.include_router(audit.router, prefix="/audit", tags=["Audit"])
