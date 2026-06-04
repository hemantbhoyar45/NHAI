"""
backend/app/models/attendance.py
DynamoDB item shape for AttendanceRecord.
Mirrors §10 data model exactly.
"""
from typing import TypedDict, Literal


class GeoItem(TypedDict):
    lat: float
    lng: float
    accuracy_m: float


class AttendanceItem(TypedDict):
    """DynamoDB item for the Attendance table. PK = record_id."""
    record_id: str
    employee_id: str
    device_id: str
    timestamp: str
    geo: GeoItem
    trust_score: int
    face_match_score: float
    liveness_score: float
    liveness_mode: Literal["passive", "passive+active"]
    prev_hash: str
    record_hash: str
    sync_status: Literal["pending", "synced", "verified"]
