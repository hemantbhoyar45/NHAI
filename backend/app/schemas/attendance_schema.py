"""
backend/app/schemas/attendance_schema.py
AttendanceRecord and Sync batch Pydantic schemas.
Mirrors shared/types/attendance.ts — G14.
"""
from pydantic import BaseModel, Field, field_validator
from typing import Literal, List, Optional
import re


# ── Geo ───────────────────────────────────────────────────────────────────────

class GeoPoint(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    accuracy_m: float = Field(..., ge=0)


# ── Full attendance record (canonical shape from §10) ─────────────────────────

class AttendanceRecord(BaseModel):
    record_id: str
    employee_id: str = Field(..., min_length=1)
    device_id: str = Field(..., min_length=1)
    timestamp: str = Field(..., description="Device clock ISO8601")
    geo: GeoPoint
    trust_score: int = Field(..., ge=0, le=100)
    face_match_score: float = Field(..., ge=0, le=1)
    liveness_score: float = Field(..., ge=0, le=1)
    liveness_mode: Literal["passive", "passive+active"]
    prev_hash: str = Field(..., min_length=1)
    record_hash: str = Field(..., min_length=1)
    sync_status: Literal["pending", "synced", "verified"]


# ── Sync batch (POST /sync) ───────────────────────────────────────────────────

class SyncRequest(BaseModel):
    """Signed batch from mobile device."""
    device_id: str = Field(..., min_length=1)
    batch_signature: str = Field(..., min_length=1, description="Device signs the batch")
    records: List[AttendanceRecord] = Field(..., min_length=1)


class SyncResponse(BaseModel):
    """Backend response after chain verification."""
    verified_ids: List[str]           # record_ids whose chain was valid
    rejected_ids: List[str]           # record_ids with broken chain
    chain_valid: bool                 # True if entire batch chain is intact


# ── Legacy bulk-sync (kept for backward compat with existing attendance.py) ───

class BulkSyncRequest(BaseModel):
    records: List[dict]


# ── Queries / responses ───────────────────────────────────────────────────────

class AttendanceQuery(BaseModel):
    employee_id: Optional[str] = None
    from_date: Optional[str] = None
    to_date: Optional[str] = None
    sync_status: Optional[Literal["pending", "synced", "verified"]] = None
    limit: int = Field(default=50, ge=1, le=500)
