from typing import List
from app.schemas import SyncRequest, SyncResponse
from app.repositories.sync_repo import SyncRepository
from app.services.ledger_verifier import LedgerVerifierService
from app.utils import logger


class SyncService:
    """
    Business logic for batch synchronization.
    """

    def __init__(self, repo: SyncRepository):
        self._repo = repo

    def ingest_batch(self, request: SyncRequest) -> SyncResponse:
        """
        Verifies the hash-chain continuity, then writes valid records.
        Returns the confirmed verified_ids.
        """
        logger.info(f"Ingesting sync batch from device {request.device_id} with {len(request.records)} records")

        # 1. Cryptographic chain verification
        chain_valid = LedgerVerifierService.verify_chain(request.records)
        
        verified_ids = []
        rejected_ids = []

        if chain_valid:
            # Map Pydantic schemas to native dicts for DynamoDB
            db_records = [r.model_dump() for r in request.records]
            
            # Server sets sync_status to verified
            for dr in db_records:
                dr["sync_status"] = "verified"

            # 2. Batch write
            self._repo.batch_write(db_records)
            verified_ids = [r.record_id for r in request.records]
        else:
            logger.warning("Batch hash chain broken. Rejecting all records.")
            rejected_ids = [r.record_id for r in request.records]

        return SyncResponse(
            verified_ids=verified_ids,
            rejected_ids=rejected_ids,
            chain_valid=chain_valid
        )
