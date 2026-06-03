from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid

from boto3.dynamodb.conditions import Attr

from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException


class AttendanceRepository:
    """
    Data-access layer for attendance records.
    All DynamoDB operations are isolated here.
    """

    def __init__(self, db: DynamoDBClient):
        self._table = db.attendance_table

    def insert(self, payload: Dict[str, Any]) -> str:
        """Insert a single attendance record. Returns the generated ID."""
        record_id = str(uuid.uuid4())
        item = {
            "id": record_id,
            "emp_id": payload.get("emp_id", "UNKNOWN"),
            "timestamp": payload.get("timestamp", datetime.utcnow().isoformat()),
            "location": payload.get("location", "N/A"),
            "trust_risk": payload.get("trust_risk", "Low"),
            "created_at": datetime.utcnow().isoformat(),
        }
        try:
            self._table.put_item(Item=item)
            logger.info(f"Attendance record inserted: {record_id}")
            return record_id
        except Exception as e:
            logger.error(f"DynamoDB insert failed: {e}")
            raise DatabaseException(detail=f"Failed to insert attendance record: {e}")

    def fetch_all(self, emp_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
        """Fetch attendance records, optionally filtered by emp_id."""
        try:
            if emp_id:
                response = self._table.scan(
                    FilterExpression=Attr("emp_id").eq(emp_id),
                    Limit=limit,
                )
            else:
                response = self._table.scan(Limit=limit)

            items = response.get("Items", [])
            logger.info(f"Fetched {len(items)} attendance records (filter: {emp_id})")
            return items
        except Exception as e:
            logger.error(f"DynamoDB fetch failed: {e}")
            raise DatabaseException(detail=f"Failed to fetch attendance records: {e}")
