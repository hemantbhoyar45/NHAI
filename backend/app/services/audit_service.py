import uuid
from datetime import datetime
from typing import List, Optional

from app.repositories.audit_repo import AuditRepository
from app.schemas import AuditLogCreate, AuditLogResponse
from app.utils import logger


class AuditService:
    """
    Business logic for immutable audit logging.
    """

    def __init__(self, repo: AuditRepository):
        self._repo = repo

    def log(self, entry: AuditLogCreate) -> None:
        """Log an immutable audit action."""
        try:
            item = {
                "audit_id": str(uuid.uuid4()),
                "at": datetime.utcnow().isoformat(),
                "actor_role": entry.actor_role,
                "actor_id": entry.actor_id,
                "action": entry.action,
                "target": entry.target,
                "before": entry.before,
                "after": entry.after
            }
            self._repo.insert(item)
            logger.info(f"Audit action logged: {entry.action} by {entry.actor_id}")
        except Exception as e:
            # Audit log failures shouldn't block the main flow, but must be alerted
            logger.error(f"Failed to process audit log: {e}")

    def list_logs(
        self,
        actor_id: Optional[str] = None,
        limit: int = 100,
    ) -> List[AuditLogResponse]:
        """Return audit log entries, newest-first, optionally filtered by actor."""
        items = self._repo.scan(actor_id=actor_id, limit=limit)
        result = []
        for item in items:
            try:
                result.append(AuditLogResponse(**item))
            except Exception as e:
                logger.warning(f"Skipping malformed audit log item: {e}")
        return result

