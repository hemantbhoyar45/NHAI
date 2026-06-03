from fastapi import APIRouter, Depends, Query
from typing import Optional, List, Dict, Any

from app.schemas import (
    AttendanceCreate,
    AttendanceResponse,
    AttendanceBulkSync,
    BulkSyncResponse,
)
from app.services.attendance_service import AttendanceService
from app.api.dependencies import get_attendance_service


router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("", response_model=AttendanceResponse, status_code=201)
@router.post("/check-in", response_model=AttendanceResponse, status_code=201, include_in_schema=False)
async def create_attendance(
    record: AttendanceCreate,
    service: AttendanceService = Depends(get_attendance_service),
):
    """Record a single attendance check-in."""
    return service.check_in(record)


@router.post("/bulk-sync", response_model=BulkSyncResponse)
async def bulk_sync(
    payload: AttendanceBulkSync,
    service: AttendanceService = Depends(get_attendance_service),
):
    """Sync a batch of offline SQLite attendance records."""
    count = service.bulk_sync(payload.records)
    return BulkSyncResponse(status="success", synchronized=count)


@router.get("", response_model=List[Dict[str, Any]])
async def get_attendance(
    emp_id: Optional[str] = Query(None, description="Filter by employee ID"),
    service: AttendanceService = Depends(get_attendance_service),
):
    """Retrieve attendance records, optionally filtered by employee."""
    return service.get_history(emp_id=emp_id)
