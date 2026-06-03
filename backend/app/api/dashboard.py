from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.schemas import DashboardMetrics
from app.services.attendance_service import DashboardService
from app.api.dependencies import get_dashboard_service


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardMetrics)
@router.get("/metrics/{emp_id}", response_model=DashboardMetrics, include_in_schema=False)
async def get_dashboard(
    emp_id: Optional[str] = None,
    service: DashboardService = Depends(get_dashboard_service),
):
    """Retrieve aggregated dashboard metrics."""
    return service.get_metrics(emp_id=emp_id)
