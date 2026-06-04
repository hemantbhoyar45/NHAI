from pydantic import BaseModel, Field, constr, conlist
from typing import List
from enum import Enum
from datetime import datetime

class StatusEnum(str, Enum):
    active = 'active'
    suspended = 'suspended'

class PlatformEnum(str, Enum):
    android = 'android'
    ios = 'ios'

class SyncStatusEnum(str, Enum):
    pending = 'pending'
    synced = 'synced'
    verified = 'verified'

class LivenessModeEnum(str, Enum):
    passive = 'passive'
    passive_active = 'passive+active'

class GeoSchema(BaseModel):
    lat: float
    lng: float
    accuracy_m: float

class EmployeeSchema(BaseModel):
    employee_id: str
    name: str
    face_embedding: conlist(float, min_length=512, max_length=512)
    embedding_version: str
    enrolled_at: datetime
    consent_at: datetime
    status: StatusEnum

class DeviceSchema(BaseModel):
    device_id: str
    employee_id: str
    platform: PlatformEnum
    public_key: str
    registered_at: datetime

class AttendanceRecordSchema(BaseModel):
    record_id: str
    employee_id: str
    device_id: str
    # Kept as the raw ISO8601 string the device sent (e.g. "...Z"), NOT reparsed
    # to datetime — the hash chain is computed over this exact string, and Python's
    # datetime.isoformat() ("+00:00", microseconds) would not match JS toISOString().
    timestamp: str
    geo: GeoSchema
    trust_score: float = Field(..., ge=0, le=100)
    face_match_score: float = Field(..., ge=0, le=1)
    liveness_score: float = Field(..., ge=0, le=1)
    liveness_mode: LivenessModeEnum
    prev_hash: str
    record_hash: str
    sync_status: SyncStatusEnum

class SyncBatchSchema(BaseModel):
    device_id: str
    signature: str
    records: List[AttendanceRecordSchema]

class SyncResponseSchema(BaseModel):
    verified_ids: List[str]
    failed_ids: List[str] = []
