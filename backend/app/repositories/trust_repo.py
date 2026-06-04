from typing import Dict, Any, List
import uuid
from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException

class TrustRepository:
    """
    Data-access layer for TrustLogs records.
    """
    def __init__(self, db: DynamoDBClient):
        self._table = db.trust_table

    def insert(self, item: Dict[str, Any]) -> None:
        """Insert a single TrustLog entry."""
        try:
            self._table.put_item(Item=item)
        except Exception as e:
            logger.error(f"DynamoDB insert failed for trust log: {e}")
            raise DatabaseException(detail=f"Failed to insert trust log: {e}")
