from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List
from app.schemas.fraud_schema import FraudFlagResponse, FraudFlagUpdate
from app.services.fraud_service import FraudService
from app.api.dependencies import get_fraud_service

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
    service: FraudService = Depends(get_fraud_service)
):
    """Review or dismiss a fraud flag."""
    try:
        return service.update_flag(flag_id, update_data.status)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
