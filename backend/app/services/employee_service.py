from typing import List, Optional

from app.repositories.employee_repo import EmployeeRepository
from app.schemas.employee_schema import EnrollRequest, EnrollResponse, EmployeeResponse
from app.utils import logger


class EmployeeService:
    """
    Business logic for Employee enrollment and management.
    """

    def __init__(self, repo: EmployeeRepository):
        self._repo = repo

    def enroll(self, data: EnrollRequest) -> EnrollResponse:
        """Enroll a new employee and register their device.

        G7: the 512-d face_embedding never leaves the device, so it is never
        stored here — only the employee metadata and device binding are persisted.
        """
        logger.info(f"Enrolling employee: {data.employee_id}")

        emp_item = {
            "employee_id": data.employee_id,
            "name": data.name,
            "embedding_version": data.embedding_version,
            "enrolled_at": data.enrolled_at,
            "consent_at": data.consent_at,
            "status": "active",
        }
        self._repo.put_employee(emp_item)

        dev_item = {
            "device_id": data.device_id,
            "employee_id": data.employee_id,
            "platform": data.platform,
            "public_key": data.public_key,
            "registered_at": data.enrolled_at,
        }
        self._repo.put_device(dev_item)

        return EnrollResponse(
            employee_id=data.employee_id,
            device_id=data.device_id,
            status="active",
            enrolled_at=data.enrolled_at,
        )

    def get_employee(self, employee_id: str) -> Optional[EmployeeResponse]:
        """Fetch a specific employee."""
        item = self._repo.get_employee(employee_id)
        if not item:
            return None

        return EmployeeResponse(**item)

    def list_employees(self) -> List[EmployeeResponse]:
        """List all active employees."""
        items = self._repo.scan_by_status("active")
        return [EmployeeResponse(**item) for item in items]
