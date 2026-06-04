from typing import Dict, Any, List, Optional
from boto3.dynamodb.conditions import Attr
from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException


class AuditRepository:
    """
    Data-access layer for Audit logs.
    """

    def __init__(self, db: DynamoDBClient):
        self._table = db.audit_table

    def insert(self, item: Dict[str, Any]) -> None:
        """Insert an audit log entry."""
        try:
            self._table.put_item(Item=item)
            logger.info(f"Audit log inserted: {item.get('audit_id')}")
        except Exception as e:
            logger.error(f"DynamoDB audit insert failed: {e}")
            raise DatabaseException(detail=f"Failed to insert audit log: {e}")

    def scan(self, actor_id: Optional[str] = None, limit: int = 100) -> List[Dict[str, Any]]:
        """Scan audit logs, optionally filtered by actor_id, newest-first."""
        try:
            kwargs: Dict[str, Any] = {"Limit": min(limit, 500)}
            if actor_id:
                kwargs["FilterExpression"] = Attr("actor_id").eq(actor_id)
            response = self._table.scan(**kwargs)
            items = response.get("Items", [])
            # Sort newest-first by 'at' timestamp
            items.sort(key=lambda x: x.get("at", ""), reverse=True)
            return items[:limit]
        except Exception as e:
            logger.error(f"DynamoDB audit scan failed: {e}")
            return []

