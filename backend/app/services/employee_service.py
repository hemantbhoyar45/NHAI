from typing import List, Optional
from datetime import datetime

from app.repositories.employee_repo import EmployeeRepository
from app.schemas import EnrollRequest, EmployeeResponse
from app.utils import logger


class EmployeeService:
    """
    Business logic for Employee enrollment and management.
    """

    def __init__(self, repo: EmployeeRepository):
        self._repo = repo

    def enroll(self, data: EnrollRequest) -> EmployeeResponse:
        """Enroll a new employee and register their device."""
        logger.info(f"Enrolling employee: {data.employee_id}")
        now = datetime.utcnow().isoformat()
        
        emp_item = {
            "employee_id": data.employee_id,
            "name": data.name,
            "embedding_version": "v1_mvp",
            "enrolled_at": now,
            "consent_at": now,
            "status": "active"
        }
        self._repo.put_employee(emp_item)
        
        dev_item = {
            "device_id": data.device_id,
            "employee_id": data.employee_id,
            "platform": "android", # We can update this later
            "public_key": data.device_public_key,
            "registered_at": now
        }
        self._repo.put_device(dev_item)
        
        return EmployeeResponse(
            employee_id=data.employee_id,
            name=data.name,
            status="active",
            enrolled_at=now,
            device_id=data.device_id
        )

    def get_employee(self, employee_id: str) -> Optional[EmployeeResponse]:
        """Fetch a specific employee."""
        item = self._repo.get_employee(employee_id)
        if not item:
            return None
            
        return EmployeeResponse(
            employee_id=item["employee_id"],
            name=item["name"],
            status=item["status"],
            enrolled_at=item["enrolled_at"],
            device_id="unknown" 
        )

    def list_employees(self) -> List[EmployeeResponse]:
        """List all active employees."""
        items = self._repo.scan_by_status("active")
        return [
            EmployeeResponse(
                employee_id=item.get("employee_id", ""),
                name=item.get("name", ""),
                status=item.get("status", "active"),
                enrolled_at=item.get("enrolled_at", ""),
                device_id="unknown"
            ) for item in items
        ]
