"""
Dependency injection wiring for the API layer.
All service and repository instances are constructed here
and injected via FastAPI's Depends().
"""

from fastapi import Depends

from app.database.dynamodb import DynamoDBClient, get_dynamo_client
from app.repositories.attendance_repo import AttendanceRepository
from app.services.attendance_service import AttendanceService, DashboardService

from app.repositories import EmployeeRepository, SyncRepository, AuditRepository
from app.services import EmployeeService, SyncService, AuditService
from app.services.ledger_verifier import LedgerVerifierService

def get_ledger_verifier(
    att_repo: AttendanceRepository = Depends(get_attendance_repo),
    emp_repo: EmployeeRepository = Depends(get_employee_repo)
) -> LedgerVerifierService:
    return LedgerVerifierService(att_repo, emp_repo)

def get_attendance_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> AttendanceRepository:
    return AttendanceRepository(db)


def get_attendance_service(repo: AttendanceRepository = Depends(get_attendance_repo)) -> AttendanceService:
    return AttendanceService(repo)


def get_dashboard_service(repo: AttendanceRepository = Depends(get_attendance_repo)) -> DashboardService:
    return DashboardService(repo)

def get_employee_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> EmployeeRepository:
    return EmployeeRepository(db)

def get_employee_service(repo: EmployeeRepository = Depends(get_employee_repo)) -> EmployeeService:
    return EmployeeService(repo)

def get_sync_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> SyncRepository:
    return SyncRepository(db)

def get_sync_service(repo: SyncRepository = Depends(get_sync_repo)) -> SyncService:
    return SyncService(repo)

def get_audit_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> AuditRepository:
    return AuditRepository(db)

def get_audit_service(repo: AuditRepository = Depends(get_audit_repo)) -> AuditService:
    return AuditService(repo)

