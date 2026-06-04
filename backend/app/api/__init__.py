"""
API v1 Router — aggregates all sub-routers under /api/v1 prefix.
"""

from fastapi import APIRouter

from app.api.health import router as health_router
from app.api.attendance import router as attendance_router
from app.api.dashboard import router as dashboard_router
from app.api.employee import router as employee_router
from app.api.sync import router as sync_router
from app.api.audit import router as audit_router
from app.api.fraud import router as fraud_router
from app.api.reports import router as reports_router
from app.api.workforce import router as workforce_router


api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(health_router)
api_v1_router.include_router(attendance_router)
api_v1_router.include_router(dashboard_router)
api_v1_router.include_router(employee_router)
api_v1_router.include_router(sync_router)
api_v1_router.include_router(audit_router)
api_v1_router.include_router(fraud_router)
api_v1_router.include_router(reports_router)
api_v1_router.include_router(workforce_router)
