from typing import Dict, Any, List, Optional
from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException
import uuid
from datetime import datetime

class FraudRepository:
    def __init__(self, db: DynamoDBClient):
        # We'll use a mocked table name or dynamic one
        self._table = getattr(db, 'fraud_table', None)
        # Mock logic if table doesn't exist
        self._mock_db: List[Dict[str, Any]] = []

    def put_flag(self, item: Dict[str, Any]) -> Dict[str, Any]:
        if not item.get("flag_id"):
            item["flag_id"] = str(uuid.uuid4())
        if not item.get("detected_at"):
            item["detected_at"] = datetime.utcnow().isoformat()
        if not item.get("status"):
            item["status"] = "open"

        if self._table:
            try:
                self._table.put_item(Item=item)
            except Exception as e:
                logger.error(f"Failed to put fraud flag: {e}")
                raise DatabaseException(f"Failed to put fraud flag: {e}")
        else:
            self._mock_db.append(item)
        
        return item

    def scan_open_flags(self) -> List[Dict[str, Any]]:
        if self._table:
            try:
                response = self._table.scan(
                    FilterExpression="status = :status",
                    ExpressionAttributeValues={":status": "open"}
                )
                return response.get("Items", [])
            except Exception as e:
                logger.error(f"Failed to scan fraud flags: {e}")
                raise DatabaseException(f"Failed to scan fraud flags: {e}")
        else:
            return [f for f in self._mock_db if f["status"] == "open"]

    def update_flag_status(self, flag_id: str, status: str) -> Optional[Dict[str, Any]]:
        if self._table:
            try:
                response = self._table.update_item(
                    Key={"flag_id": flag_id},
                    UpdateExpression="SET status = :status",
                    ExpressionAttributeValues={":status": status},
                    ReturnValues="ALL_NEW"
                )
                return response.get("Attributes")
            except Exception as e:
                logger.error(f"Failed to update fraud flag: {e}")
                raise DatabaseException(f"Failed to update fraud flag: {e}")
        else:
            for flag in self._mock_db:
                if flag["flag_id"] == flag_id:
                    flag["status"] = status
                    return flag
            return None
