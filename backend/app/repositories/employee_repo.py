from typing import List, Dict, Any, Optional
from boto3.dynamodb.conditions import Attr

from app.database.dynamodb import DynamoDBClient
from app.utils import logger, DatabaseException


class EmployeeRepository:
    """
    Data-access layer for Employee and Device records.
    """

    def __init__(self, db: DynamoDBClient):
        self._emp_table = db.employee_table
        self._dev_table = db.device_table

    def put_employee(self, item: Dict[str, Any]) -> None:
        """Insert or update an employee record."""
        try:
            self._emp_table.put_item(Item=item)
            logger.info(f"Employee record saved: {item.get('employee_id')}")
        except Exception as e:
            logger.error(f"DynamoDB put_employee failed: {e}")
            raise DatabaseException(detail=f"Failed to save employee: {e}")

    def get_employee(self, employee_id: str) -> Optional[Dict[str, Any]]:
        """Fetch an employee by ID."""
        try:
            response = self._emp_table.get_item(Key={"employee_id": employee_id})
            return response.get("Item")
        except Exception as e:
            logger.error(f"DynamoDB get_employee failed: {e}")
            raise DatabaseException(detail=f"Failed to fetch employee: {e}")

    def scan_by_status(self, status: str) -> List[Dict[str, Any]]:
        """Scan employees by status (e.g. 'active')."""
        try:
            response = self._emp_table.scan(
                FilterExpression=Attr("status").eq(status)
            )
            return response.get("Items", [])
        except Exception as e:
            logger.error(f"DynamoDB scan_by_status failed: {e}")
            raise DatabaseException(detail=f"Failed to scan employees: {e}")

    def put_device(self, item: Dict[str, Any]) -> None:
        """Insert a device record."""
        try:
            self._dev_table.put_item(Item=item)
            logger.info(f"Device record saved: {item.get('device_id')}")
        except Exception as e:
            logger.error(f"DynamoDB put_device failed: {e}")
            raise DatabaseException(detail=f"Failed to save device: {e}")

    def get_device(self, device_id: str) -> Optional[Dict[str, Any]]:
        """Fetch a device by ID."""
        try:
            response = self._dev_table.get_item(Key={"device_id": device_id})
            return response.get("Item")
        except Exception as e:
            logger.error(f"DynamoDB get_device failed: {e}")
            raise DatabaseException(detail=f"Failed to fetch device: {e}")
