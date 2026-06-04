from typing import List, Dict, Any
from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException


class SyncRepository:
    """
    Data-access layer for batch sync operations.
    """

    def __init__(self, db: DynamoDBClient):
        self._table = db.attendance_table

    def batch_write(self, records: List[Dict[str, Any]]) -> None:
        """Write a batch of records using DynamoDB batch_writer."""
        if not records:
            return

        try:
            with self._table.batch_writer() as batch:
                for record in records:
                    batch.put_item(Item=record)
            logger.info(f"DynamoDB batch_writer successfully wrote {len(records)} records")
        except Exception as e:
            logger.error(f"DynamoDB batch_writer failed: {e}")
            raise DatabaseException(detail=f"Failed to batch write records: {e}")
