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
from app.repositories.trust_repo import TrustRepository
from app.repositories.fraud_repo import FraudRepository
from app.repositories.identity_profile_repo import IdentityProfileRepository
from app.services import EmployeeService, SyncService, AuditService
from app.services.ledger_verifier import LedgerVerifierService
from app.services.trust_recorder import TrustRecorderService
from app.services.fraud_service import FraudService
from app.services.anomaly_service import AnomalyService
from app.services.identity_profile_service import IdentityProfileService

def get_attendance_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> AttendanceRepository:
    return AttendanceRepository(db)


def get_fraud_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> FraudRepository:
    return FraudRepository(db)

def get_identity_profile_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> IdentityProfileRepository:
    return IdentityProfileRepository(db)

def get_anomaly_service() -> AnomalyService:
    return AnomalyService()

def get_identity_profile_service(repo: IdentityProfileRepository = Depends(get_identity_profile_repo)) -> IdentityProfileService:
    return IdentityProfileService(repo)

def get_fraud_service(
    repo: FraudRepository = Depends(get_fraud_repo),
    anomaly_service: AnomalyService = Depends(get_anomaly_service),
    attendance_repo: AttendanceRepository = Depends(get_attendance_repo),
) -> FraudService:
    return FraudService(repo, anomaly_service, attendance_repo)

def get_trust_repo(db: DynamoDBClient = Depends(get_dynamo_client)) -> TrustRepository:
    return TrustRepository(db)

def get_trust_recorder(repo: TrustRepository = Depends(get_trust_repo)) -> TrustRecorderService:
    return TrustRecorderService(repo)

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

def get_ledger_verifier(
    att_repo: AttendanceRepository = Depends(get_attendance_repo),
    emp_repo: EmployeeRepository = Depends(get_employee_repo),
    trust_rec: TrustRecorderService = Depends(get_trust_recorder),
    fraud_service: FraudService = Depends(get_fraud_service),
    identity_profile_service: IdentityProfileService = Depends(get_identity_profile_service)
) -> LedgerVerifierService:
    return LedgerVerifierService(att_repo, emp_repo, trust_rec, fraud_service, identity_profile_service)

