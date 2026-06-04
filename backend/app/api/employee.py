from fastapi import APIRouter, Depends, HTTPException
from typing import List

from app.schemas.employee_schema import EnrollRequest, EnrollResponse, EmployeeResponse
from app.schemas import AuditLogCreate
from app.services.employee_service import EmployeeService
from app.services.audit_service import AuditService
from app.api.dependencies import get_employee_service, get_audit_service


router = APIRouter(prefix="/employee", tags=["Employee"])

@router.post("/enroll", response_model=EnrollResponse, status_code=201)
async def enroll_employee(
    request: EnrollRequest,
    service: EmployeeService = Depends(get_employee_service),
    audit: AuditService = Depends(get_audit_service),
):
    """Enroll a new employee and register their device. G7: no face_embedding crosses the wire."""
    if not request.consent_at:
        raise HTTPException(status_code=400, detail="DPDP Rule Violation: consent_at is required")

    result = service.enroll(request)
    audit.log(AuditLogCreate(
        actor_role="system",
        actor_id=request.employee_id,
        action="enroll",
        target=request.employee_id,
        after={"device_id": request.device_id, "platform": request.platform, "status": "active"},
    ))
    return result

@router.get("", response_model=List[EmployeeResponse])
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
