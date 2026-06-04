from typing import Dict, Any, Optional
from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException

class IdentityProfileRepository:
    def __init__(self, db: DynamoDBClient):
        self._table = getattr(db, 'identity_profile_table', None)
        self._mock_db: Dict[str, Dict[str, Any]] = {}

    def get_profile(self, employee_id: str) -> Optional[Dict[str, Any]]:
        if self._table:
            try:
                response = self._table.get_item(Key={"employee_id": employee_id})
                return response.get("Item")
            except Exception as e:
                logger.error(f"Failed to get identity profile: {e}")
                raise DatabaseException(f"Failed to get identity profile: {e}")
        else:
            return self._mock_db.get(employee_id)

    def put_profile(self, item: Dict[str, Any]) -> Dict[str, Any]:
        if self._table:
            try:
                self._table.put_item(Item=item)
            except Exception as e:
                logger.error(f"Failed to put identity profile: {e}")
                raise DatabaseException(f"Failed to put identity profile: {e}")
        else:
            self._mock_db[item["employee_id"]] = item
        return item
