import hashlib
from typing import List

from app.schemas import AttendanceRecord
from app.utils import logger


class LedgerVerifier:
    """
    Cryptographic verification of the attendance ledger hash chain.
    """

    @staticmethod
    def calculate_hash(record: AttendanceRecord) -> str:
        """Recompute the hash exactly as the mobile device does."""
        payload = "|".join([
            record.record_id,
            record.employee_id,
            record.device_id,
            record.timestamp,
            f"{record.geo.lat:.6f}",
            f"{record.geo.lng:.6f}",
            f"{record.geo.accuracy_m:.2f}",
            str(record.trust_score),
            f"{record.face_match_score:.4f}",
            f"{record.liveness_score:.4f}",
            record.liveness_mode,
            record.prev_hash
        ])
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()

    @staticmethod
    def verify_chain(records: List[AttendanceRecord]) -> bool:
        """Verify the cryptographic chain of a batch of records."""
        if not records:
            return True

        # Sort by timestamp to ensure chronological sequence
        sorted_records = sorted(records, key=lambda r: r.timestamp)

        for i, record in enumerate(sorted_records):
            # 1. Verify self-hash
            expected_hash = LedgerVerifier.calculate_hash(record)
            if expected_hash != record.record_hash:
                logger.warning(f"Hash mismatch for record {record.record_id}. Expected {expected_hash}, got {record.record_hash}")
                return False

            # 2. Verify chain linkage
            if i > 0:
                prev_record = sorted_records[i - 1]
                if record.prev_hash != prev_record.record_hash:
                    logger.warning(f"Chain broken between {prev_record.record_id} and {record.record_id}")
                    return False

        logger.info(f"Successfully verified hash chain for {len(records)} records")
        return True
