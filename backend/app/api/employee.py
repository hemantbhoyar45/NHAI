from fastapi import APIRouter, Depends, HTTPException
from typing import List

from app.schemas.enrollment import EnrollmentPayload
from app.schemas.shared_contracts import EmployeeSchema
from app.services.employee_service import EmployeeService
from app.api.dependencies import get_employee_service


router = APIRouter(prefix="/employee", tags=["Employee"])


@router.post("/enroll", response_model=EmployeeSchema, status_code=201)
async def enroll_employee(
    request: EnrollmentPayload,
    service: EmployeeService = Depends(get_employee_service)
):
    """Enroll a new employee and register their device."""
    if not request.employee.consent_at:
        raise HTTPException(status_code=400, detail="DPDP Rule Violation: consent_at is required")
        
    return service.enroll(request)


@router.get("s", response_model=List[EmployeeSchema])
async def list_employees(
    service: EmployeeService = Depends(get_employee_service)
):
    """List all active employees."""
    return service.list_employees()


@router.get("/{employee_id}", response_model=EmployeeSchema)
async def get_employee(
    employee_id: str,
    service: EmployeeService = Depends(get_employee_service)
):
    """Get a specific employee by ID."""
    emp = service.get_employee(employee_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp
