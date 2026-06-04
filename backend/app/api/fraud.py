from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List
from app.schemas.fraud_schema import FraudFlagResponse, FraudFlagUpdate
from app.schemas import AuditLogCreate
from app.services.fraud_service import FraudService
from app.services.audit_service import AuditService
from app.api.dependencies import get_fraud_service, get_audit_service

router = APIRouter(prefix="/fraud", tags=["Fraud"])

@router.get("/flags", response_model=List[FraudFlagResponse])
async def list_fraud_flags(
    service: FraudService = Depends(get_fraud_service)
):
    """List all open fraud flags."""
    return service.list_flags()

@router.patch("/flags/{flag_id}", response_model=FraudFlagResponse)
async def update_fraud_flag(
    flag_id: str,
    update_data: FraudFlagUpdate,
    service: FraudService = Depends(get_fraud_service),
    audit: AuditService = Depends(get_audit_service),
):
    """Review or dismiss a fraud flag."""
    try:
        result = service.update_flag(flag_id, update_data.status)
        audit.log(AuditLogCreate(
            actor_role="admin",
            actor_id="admin",
            action=f"fraud_flag_{update_data.status}",
            target=flag_id,
            after={"status": update_data.status},
        ))
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
