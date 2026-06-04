import uuid
from datetime import datetime
from typing import Dict, Any
from app.repositories.trust_repo import TrustRepository
from app.utils import logger

class TrustRecorderService:
    """
    Service to record Trust Scores explicitly to satisfy G6.
    """
    def __init__(self, repo: TrustRepository):
        self._repo = repo

    def record_trust(self, attendance_record: Dict[str, Any]) -> None:
        """
        Receives an ingested attendance record and stores its trust score separately in TrustLogs.
        Server STORES trust; never recomputes a different value.
        """
        try:
            log_id = str(uuid.uuid4())
            item = {
                "log_id": log_id,
                "record_id": attendance_record.get("record_id"),
                "employee_id": attendance_record.get("employee_id"),
                "components": {
                    "face": attendance_record.get("face_match_score", 0.0),
                    "liveness": attendance_record.get("liveness_score", 0.0),
                    "device": 1.0, # Phase 1 MVP default
                    "behavior": 1.0 # Phase 1 MVP default
                },
                "trust_score": attendance_record.get("trust_score"),
                "weights_version": "v1_mvp",
                "computed_at": attendance_record.get("timestamp") or datetime.utcnow().isoformat()
            }
            self._repo.insert(item)
            logger.info(f"Trust recorded for attendance record: {attendance_record.get('record_id')} - Score: {item['trust_score']}")
        except Exception as e:
            logger.error(f"Failed to record trust: {e}")
