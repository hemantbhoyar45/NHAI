from typing import List
import hashlib
import json

from app.schemas.shared_contracts import SyncBatchSchema, SyncResponseSchema
from app.repositories.attendance_repo import AttendanceRepository
from app.repositories.employee_repo import EmployeeRepository
from app.services.trust_recorder import TrustRecorderService
from app.services.fraud_service import FraudService
from app.services.identity_profile_service import IdentityProfileService
from app.utils import logger


class LedgerVerifierService:
    def __init__(self, attendance_repo: AttendanceRepository, employee_repo: EmployeeRepository, trust_recorder: TrustRecorderService, fraud_service: FraudService, identity_profile_service: IdentityProfileService):
        self._attendance_repo = attendance_repo
        self._employee_repo = employee_repo
        self._trust_recorder = trust_recorder
        self._fraud_service = fraud_service
        self._identity_profile_service = identity_profile_service

    @staticmethod
    def calculate_hash(record) -> str:
        record_dict = record.model_dump()
        timestamp_str = record.timestamp.isoformat() if hasattr(record.timestamp, 'isoformat') else str(record.timestamp)
        calc_fields = {
            "record_id": record.record_id,
            "employee_id": record.employee_id,
            "device_id": record.device_id,
            "timestamp": timestamp_str,
            "geo": record_dict["geo"],
            "trust_score": record.trust_score,
            "liveness_score": record.liveness_score,
            "liveness_mode": record.liveness_mode.value if hasattr(record.liveness_mode, 'value') else record.liveness_mode
        }
        canonical_string = json.dumps(calc_fields, sort_keys=True, separators=(',', ':'))
        combined = record.prev_hash + canonical_string
        return hashlib.sha256(combined.encode('utf-8')).hexdigest()

    @staticmethod
    def verify_chain(records: List) -> bool:
        if not records:
            return True
        records_sorted = sorted(records, key=lambda r: r.timestamp)
        for i, record in enumerate(records_sorted):
            if record.record_hash != LedgerVerifierService.calculate_hash(record):
                return False
            if i > 0 and record.prev_hash != records_sorted[i-1].record_hash:
                return False
        return True

    def verify_and_store_batch(self, batch: SyncBatchSchema) -> SyncResponseSchema:
        logger.info(f"Processing sync batch for device: {batch.device_id}")
        
        verified_ids = []
        failed_ids = []
        
        if not self.verify_chain(batch.records):
            logger.warning(f"Batch rejected due to invalid chain for device {batch.device_id}")
            return SyncResponseSchema(verified_ids=[], failed_ids=[r.record_id for r in batch.records])
            
        for record in batch.records:
            try:
                record_dict = record.model_dump()
                item_to_store = record_dict
                item_to_store["timestamp"] = record.timestamp.isoformat() if hasattr(record.timestamp, 'isoformat') else str(record.timestamp)
                item_to_store["sync_status"] = "verified"
                
                self._attendance_repo.insert(item_to_store)
                self._trust_recorder.record_trust(item_to_store)
                verified_ids.append(record.record_id)
            except Exception as e:
                logger.error(f"Failed to insert record {record.record_id}: {e}")
                failed_ids.append(record.record_id)
                
        # Phase 2: Process for fraud & anomalies
        valid_records = [record.model_dump() for record in batch.records if record.record_id in verified_ids]
        if valid_records:
            # Update timestamps for the dicts manually to be safe
            for r in valid_records:
                r["timestamp"] = r["timestamp"].isoformat() if hasattr(r["timestamp"], 'isoformat') else str(r["timestamp"])
            self._fraud_service.process_records(valid_records, self._identity_profile_service)

        return SyncResponseSchema(verified_ids=verified_ids, failed_ids=failed_ids)
