from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ---------- Attendance ----------

class AttendanceCreate(BaseModel):
    """Payload for creating a new attendance record."""
    emp_id: str = Field(..., min_length=1, description="Employee identifier")
    timestamp: str = Field(..., description="Check-in timestamp (ISO format)")
    location: Optional[str] = Field(None, description="Site or geo-fence label")
    trust_risk: Optional[str] = Field("Low", description="Risk classification from trust engine")


class AttendanceResponse(BaseModel):
    """Standard attendance record response."""
    id: str
    emp_id: str
    timestamp: str
    location: Optional[str] = None
    trust_risk: Optional[str] = "Low"
    created_at: str


class AttendanceBulkSync(BaseModel):
    """Payload for syncing offline SQLite records in bulk."""
    records: List[dict]


# ---------- Dashboard ----------

class TrustStatistics(BaseModel):
    median_trust_score: int = 0
    verified_low_risk: int = 0
    detected_high_risk: int = 0


class DashboardMetrics(BaseModel):
    attendance_count: int = 0
    trust_statistics: TrustStatistics


# ---------- Common ----------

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
