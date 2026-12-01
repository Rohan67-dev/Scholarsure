"""Top-level API v1 router registration."""

from fastapi import APIRouter

from app.api.v1 import (
    auth,
    documents,
    health,
    profiles,
    reports,
    schemes,
    users,
    verification,
)


api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(users.router)
api_v1_router.include_router(profiles.router)
api_v1_router.include_router(documents.router)
api_v1_router.include_router(verification.router)
api_v1_router.include_router(reports.router)
api_v1_router.include_router(schemes.router)

