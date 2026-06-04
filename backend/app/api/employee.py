from fastapi import APIRouter, Depends, HTTPException
from typing import List

from app.schemas import EnrollRequest, EmployeeResponse
from app.services.employee_service import EmployeeService
from app.api.dependencies import get_employee_service


router = APIRouter(prefix="/employee", tags=["Employee"])


@router.post("/enroll", response_model=EmployeeResponse, status_code=201)
async def enroll_employee(
    request: EnrollRequest,
    service: EmployeeService = Depends(get_employee_service)
):
    """Enroll a new employee and register their device."""
    return service.enroll(request)


@router.get("s", response_model=List[EmployeeResponse])
async def list_employees(
    service: EmployeeService = Depends(get_employee_service)
):
    """List all active employees."""
    return service.list_employees()


@router.get("/{employee_id}", response_model=EmployeeResponse)
async def get_employee(
    employee_id: str,
    service: EmployeeService = Depends(get_employee_service)
):
    """Get a specific employee by ID."""
    emp = service.get_employee(employee_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp
