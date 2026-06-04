from typing import Dict, Any, Optional, List
from app.database.dynamodb import DynamoDBClient
from app.database.serialization import to_dynamo, from_dynamo
from app.utils import logger, DatabaseException

# Module-level store: survives across request-scoped repo instances within the
# running process. The DynamoDBClient exposes no identity_profile_table, so this
# is the persistence layer for profiles until a real table is provisioned.
_PROFILE_STORE: Dict[str, Dict[str, Any]] = {}


class IdentityProfileRepository:
    def __init__(self, db: DynamoDBClient):
        self._table = getattr(db, 'identity_profile_table', None)

    def get_profile(self, employee_id: str) -> Optional[Dict[str, Any]]:
        if self._table:
            try:
                response = self._table.get_item(Key={"employee_id": employee_id})
                return from_dynamo(response.get("Item"))
            except Exception as e:
                logger.error(f"Failed to get identity profile: {e}")
                raise DatabaseException(f"Failed to get identity profile: {e}")
        else:
            return _PROFILE_STORE.get(employee_id)

    def put_profile(self, item: Dict[str, Any]) -> Dict[str, Any]:
        if self._table:
            try:
                # trust_history holds numeric scores → Decimal for DynamoDB.
                self._table.put_item(Item=to_dynamo(item))
            except Exception as e:
                logger.error(f"Failed to put identity profile: {e}")
                raise DatabaseException(f"Failed to put identity profile: {e}")
        else:
            _PROFILE_STORE[item["employee_id"]] = item
        return item

    def list_profiles(self) -> List[Dict[str, Any]]:
        """Return all identity profiles."""
        if self._table:
            try:
                response = self._table.scan()
                return from_dynamo(response.get("Items", []))
            except Exception as e:
                logger.error(f"Failed to scan identity profiles: {e}")
                raise DatabaseException(f"Failed to scan identity profiles: {e}")
        else:
            return list(_PROFILE_STORE.values())
