"""
backend/app/schemas/trust_schema.py
Trust Score schemas.
Mirrors shared/types/trust.ts — G14.
G6: Server STORES trust; never recomputes a different value.
"""
from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime


class TrustComponents(BaseModel):
    face: float = Field(..., ge=0, le=1)
    liveness: float = Field(..., ge=0, le=1)
    device: float = Field(..., ge=0, le=1)
    behavior: float = Field(..., ge=0, le=1)  # MVP: 1.0; Phase 2: from anomaly model


class TrustLogCreate(BaseModel):
    """Created server-side when a sync record is ingested."""
    record_id: str
    employee_id: str
    components: TrustComponents
    weights_version: str = Field(default="v1_mvp")
    computed_at: str = Field(..., description="ISO8601 from device timestamp")


class TrustLogResponse(TrustLogCreate):
    log_id: str
