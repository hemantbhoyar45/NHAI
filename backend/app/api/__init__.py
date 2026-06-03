"""
API v1 Router — aggregates all sub-routers under /api/v1 prefix.
"""

from fastapi import APIRouter

from app.api.health import router as health_router
from app.api.attendance import router as attendance_router
from app.api.dashboard import router as dashboard_router


api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(health_router)
api_v1_router.include_router(attendance_router)
api_v1_router.include_router(dashboard_router)
