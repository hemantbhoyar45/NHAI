from fastapi import APIRouter, Depends

from app.schemas import SyncRequest, SyncResponse
from app.services.sync_service import SyncService
from app.api.dependencies import get_sync_service


router = APIRouter(prefix="/sync", tags=["Sync"])


@router.post("", response_model=SyncResponse)
async def push_batch(
    request: SyncRequest,
    service: SyncService = Depends(get_sync_service)
):
    """
    Ingest a batch of offline attendance records.
    Verifies hash-chain continuity and writes verified records to DynamoDB.
    """
    return service.ingest_batch(request)
