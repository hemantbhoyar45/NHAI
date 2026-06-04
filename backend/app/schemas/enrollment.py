from pydantic import BaseModel
from app.schemas.shared_contracts import EmployeeSchema, DeviceSchema

class EnrollmentPayload(BaseModel):
    employee: EmployeeSchema
    device: DeviceSchema
