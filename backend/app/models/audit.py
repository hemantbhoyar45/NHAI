"""
backend/app/models/audit.py
DynamoDB item shape for Audit table.
"""
from typing import TypedDict, Literal, Optional, Any, Dict


class AuditLogItem(TypedDict):
    """DynamoDB item for the Audit table. PK = audit_id."""
    audit_id: str
    at: str  # ISO8601 server timestamp
    actor_role: Literal["admin", "supervisor", "auditor", "system"]
    actor_id: str
    action: str
    target: str
    before: Optional[Dict[str, Any]]
    after: Optional[Dict[str, Any]]
