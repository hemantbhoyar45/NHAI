"""
backend/app/schemas/__init__.py
Barrel export for all Pydantic schemas.
"""

# ── Attendance ────────────────────────────────────────────────────────────────
from .attendance_schema import (
    GeoPoint,
    AttendanceRecord,
    SyncRequest,
    SyncResponse,
    BulkSyncRequest,
    AttendanceQuery,
)

# ── Employee / Device ─────────────────────────────────────────────────────────
from .employee_schema import (
    EnrollRequest,
    EnrollResponse,
    EmployeeResponse,
    DeviceResponse,
)

# ── Trust ─────────────────────────────────────────────────────────────────────
from .trust_schema import (
    TrustComponents,
    TrustLogCreate,
    TrustLogResponse,
)

# ── Audit ─────────────────────────────────────────────────────────────────────
from .audit_schema import (
    AuditLogCreate,
    AuditLogResponse,
)

# ── Fraud (Phase 2 shape) ─────────────────────────────────────────────────────
from .fraud_schema import (
    FraudFlagCreate,
    FraudFlagResponse,
    FraudFlagUpdate,
)

# ── Legacy / common (kept for backward compat with existing endpoints) ────────
from pydantic import BaseModel, Field
from typing import Optional, List


class AttendanceCreate(BaseModel):
    """Legacy single check-in payload — kept for existing /attendance endpoint."""
    emp_id: str = Field(..., min_length=1)
    timestamp: str
    location: Optional[str] = None
    trust_risk: Optional[str] = "Low"


class AttendanceResponse(BaseModel):
    id: str
    emp_id: str
    timestamp: str
    location: Optional[str] = None
    trust_risk: Optional[str] = "Low"
    created_at: str


class AttendanceBulkSync(BaseModel):
    records: List[dict]


class TrustStatistics(BaseModel):
    median_trust_score: int = 0
    verified_low_risk: int = 0
    detected_high_risk: int = 0


class DashboardMetrics(BaseModel):
    attendance_count: int = 0
    trust_statistics: TrustStatistics


class HealthResponse(BaseModel):
    status: str
    message: str
    version: str
    environment: str


class ErrorResponse(BaseModel):
    detail: str
    error_code: str = "GENERIC_ERROR"


class BulkSyncResponse(BaseModel):
    status: str
    synchronized: int
