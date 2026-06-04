from typing import Dict, Any, List, Optional

from app.repositories.attendance_repo import AttendanceRepository
from app.schemas import AttendanceCreate, AttendanceResponse, DashboardMetrics, TrustStatistics
from app.utils import logger


class AttendanceService:
    """
    Business logic for attendance operations.
    Sits between the API layer and the repository layer.
    """

    def __init__(self, repo: AttendanceRepository):
        self._repo = repo

    def check_in(self, data: AttendanceCreate) -> AttendanceResponse:
        """Process a single attendance check-in."""
        logger.info(f"Processing check-in for employee: {data.emp_id}")

        record_id = self._repo.insert(data.model_dump())

        return AttendanceResponse(
            id=record_id,
            emp_id=data.emp_id,
            timestamp=data.timestamp,
            location=data.location,
            trust_risk=data.trust_risk,
            created_at=data.timestamp,
        )

    def bulk_sync(self, records: List[dict]) -> int:
        """Sync a batch of offline SQLite records. Returns count of synced items."""
        logger.info(f"Bulk syncing {len(records)} offline records")
        synced = 0

        for item in records:
            formatted = {
                "emp_id": item.get("emp_id", "UNKNOWN"),
                "timestamp": item.get("check_in", item.get("timestamp", "UNKNOWN")),
                "location": item.get("location", "N/A"),
                "trust_risk": str(item.get("status", item.get("trust_risk", "Present"))),
            }
            try:
                self._repo.insert(formatted)
                synced += 1
            except Exception as e:
                logger.error(f"Failed to sync record: {e}")

        logger.info(f"Bulk sync complete: {synced}/{len(records)} succeeded")
        return synced

    def get_history(self, emp_id: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieve attendance history."""
        return self._repo.fetch_all(emp_id=emp_id)


class DashboardService:
    """
    Aggregation logic for dashboard metrics.
    """

    def __init__(self, repo: AttendanceRepository):
        self._repo = repo

    def get_metrics(self, emp_id: Optional[str] = None) -> DashboardMetrics:
        """Compute dashboard statistics from the real numeric trust_score of the
        ledger records (stored as Decimal in DynamoDB). Records predating the
        ledger schema (no trust_score) are skipped for the risk/median stats."""
        logger.info(f"Computing dashboard metrics (filter: {emp_id})")
        records = self._repo.fetch_all(emp_id=emp_id)
        total = len(records)

        scores: List[float] = []
        for r in records:
            ts = r.get("trust_score")
            if ts is not None:
                try:
                    scores.append(float(ts))
                except (TypeError, ValueError):
                    pass

        low_risk = sum(1 for s in scores if s >= 60)
        high_risk = sum(1 for s in scores if s < 60)

        median = 0
        if scores:
            ordered = sorted(scores)
            n = len(ordered)
            mid = n // 2
            median_val = ordered[mid] if n % 2 else (ordered[mid - 1] + ordered[mid]) / 2
            median = round(median_val)

        return DashboardMetrics(
            attendance_count=total,
            trust_statistics=TrustStatistics(
                median_trust_score=median,
                verified_low_risk=low_risk,
                detected_high_risk=high_risk,
            ),
        )
