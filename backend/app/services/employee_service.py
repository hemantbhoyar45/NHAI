from typing import List, Optional
from datetime import datetime

from app.repositories.employee_repo import EmployeeRepository
from app.schemas.enrollment import EnrollmentPayload
from app.schemas.shared_contracts import EmployeeSchema
from app.utils import logger


class EmployeeService:
    """
    Business logic for Employee enrollment and management.
    """

    def __init__(self, repo: EmployeeRepository):
        self._repo = repo

    def enroll(self, data: EnrollmentPayload) -> EmployeeSchema:
        """Enroll a new employee and register their device."""
        logger.info(f"Enrolling employee: {data.employee.employee_id}")
        
        emp_dict = data.employee.model_dump()
        # DynamoDB uses strings for datetimes, Pydantic handles datetimes
        emp_item = {
            "employee_id": emp_dict["employee_id"],
            "name": emp_dict["name"],
            "face_embedding": emp_dict["face_embedding"],
            "embedding_version": emp_dict["embedding_version"],
            "enrolled_at": emp_dict["enrolled_at"].isoformat(),
            "consent_at": emp_dict["consent_at"].isoformat(),
            "status": emp_dict["status"]
        }
        self._repo.put_employee(emp_item)
        
        dev_dict = data.device.model_dump()
        dev_item = {
            "device_id": dev_dict["device_id"],
            "employee_id": dev_dict["employee_id"],
            "platform": dev_dict["platform"],
            "public_key": dev_dict["public_key"],
            "registered_at": dev_dict["registered_at"].isoformat()
        }
        self._repo.put_device(dev_item)
        
        return data.employee

    def get_employee(self, employee_id: str) -> Optional[EmployeeSchema]:
        """Fetch a specific employee."""
        item = self._repo.get_employee(employee_id)
        if not item:
            return None
            
        return EmployeeSchema(**item)

    def list_employees(self) -> List[EmployeeSchema]:
        """List all active employees."""
        items = self._repo.scan_by_status("active")
        return [EmployeeSchema(**item) for item in items]
