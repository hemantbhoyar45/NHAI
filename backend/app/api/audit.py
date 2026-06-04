from fastapi import APIRouter, Depends, Query
from typing import List, Optional

from app.schemas import AuditLogResponse
from app.services.audit_service import AuditService
from app.api.dependencies import get_audit_service


router = APIRouter(prefix="/audit", tags=["Audit"])


@router.get("", response_model=List[AuditLogResponse])
async def list_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    actor_id: Optional[str] = Query(None),
    service: AuditService = Depends(get_audit_service),
):
    """
    Retrieve immutable audit log entries.
    Returns newest-first, capped at `limit` (default 100).
    """
    return service.list_logs(actor_id=actor_id, limit=limit)
