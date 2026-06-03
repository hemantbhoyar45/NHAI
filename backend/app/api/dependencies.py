"""
Dependency injection wiring for the API layer.
All service and repository instances are constructed here
and injected via FastAPI's Depends().
"""

from fastapi import Depends

from app.database.dynamodb import DynamoDBClient, get_dynamo_client
from app.repositories.attendance_repo import AttendanceRepository
from app.services.attendance_service import AttendanceService, DashboardService


def get_attendance_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> AttendanceRepository:
    return AttendanceRepository(db)


def get_attendance_service(repo: AttendanceRepository = Depends(get_attendance_repo)) -> AttendanceService:
    return AttendanceService(repo)


def get_dashboard_service(repo: AttendanceRepository = Depends(get_attendance_repo)) -> DashboardService:
    return DashboardService(repo)
