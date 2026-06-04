from fastapi import APIRouter, Depends, HTTPException
from app.schemas.shared_contracts import SyncBatchSchema, SyncResponseSchema
from app.services.ledger_verifier import LedgerVerifierService
from app.api.dependencies import get_ledger_verifier

router = APIRouter(prefix="/sync", tags=["Sync"])

@router.post("", response_model=SyncResponseSchema, status_code=200)
async def process_sync_batch(
    batch: SyncBatchSchema,
    service: LedgerVerifierService = Depends(get_ledger_verifier)
):
    """
    Ingest a batch of offline attendance records.
    Verifies the hash-chain and the batch signature before persisting.
    """
    try:
        result = service.verify_and_store_batch(batch)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error during sync processing")
