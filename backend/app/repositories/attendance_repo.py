from typing import List, Dict, Any, Optional
from datetime import datetime
from decimal import Decimal
import json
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
        """Insert a single attendance record, persisting the FULL payload.

        The ledger-sync flow passes a rich record (employee_id, geo, trust_score,
        hashes, etc.); we store it as-is rather than projecting onto a reduced
        shape, so it round-trips intact to the dashboard. DynamoDB rejects raw
        floats, so floats are converted to Decimal via a JSON round-trip.
        """
        # Preserve the device's record_id as the primary key when present.
        record_id = payload.get("record_id") or str(uuid.uuid4())
        item = json.loads(json.dumps(payload, default=str), parse_float=Decimal)
        item["id"] = record_id              # table partition key
        item.setdefault("record_id", record_id)
        item.setdefault("created_at", datetime.utcnow().isoformat())
        try:
            self._table.put_item(Item=item)
            logger.info(f"Attendance record inserted: {record_id}")
            return record_id
        except Exception as e:
            logger.error(f"DynamoDB insert failed: {e}")
            raise DatabaseException(detail=f"Failed to insert attendance record: {e}")

    @staticmethod
    def _decimals_to_numbers(obj: Any) -> Any:
        """Recursively convert DynamoDB Decimals back to int/float. Without this,
        Pydantic v2 serializes Decimal as a JSON *string*, so the dashboard would
        receive geo.lat / trust_score as strings (".toFixed is not a function")."""
        if isinstance(obj, list):
            return [AttendanceRepository._decimals_to_numbers(v) for v in obj]
        if isinstance(obj, dict):
            return {k: AttendanceRepository._decimals_to_numbers(v) for k, v in obj.items()}
        if isinstance(obj, Decimal):
            return int(obj) if obj % 1 == 0 else float(obj)
        return obj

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
            return [self._decimals_to_numbers(item) for item in items]
        except Exception as e:
            logger.error(f"DynamoDB fetch failed: {e}")
            raise DatabaseException(detail=f"Failed to fetch attendance records: {e}")
