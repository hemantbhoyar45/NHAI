"""
backend/app/schemas/audit_schema.py
Immutable audit log schemas (§13).
Mirrors shared/types/audit.ts — G14.
"""
from pydantic import BaseModel, Field
from typing import Literal, Optional, Any, Dict


class AuditLogCreate(BaseModel):
    """Written by audit_service.py on every state-changing action."""
    actor_role: Literal["admin", "supervisor", "auditor", "system"]
    actor_id: str = Field(..., min_length=1)
    action: str = Field(..., min_length=1, description="e.g. 'enroll', 'sync', 'threshold_change'")
    target: str = Field(..., min_length=1, description="entity acted on")
    before: Optional[Dict[str, Any]] = None   # None for create actions
    after: Optional[Dict[str, Any]] = None    # None for delete actions


class AuditLogResponse(AuditLogCreate):
    audit_id: str
    at: str = Field(..., description="ISO8601 — immutable server timestamp")
