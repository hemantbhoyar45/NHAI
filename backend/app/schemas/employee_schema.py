"""
backend/app/schemas/employee_schema.py
Employee and Device Pydantic schemas.
Mirrors shared/types/employee.ts — G14: one contract, two languages.
"""
from pydantic import BaseModel, Field, field_validator
from typing import Literal, Optional
from datetime import datetime


# ── Employee ──────────────────────────────────────────────────────────────────

class EmployeeBase(BaseModel):
    employee_id: str = Field(..., min_length=1, description="Org-issued employee PK")
    name: str = Field(..., min_length=1)
    embedding_version: str = Field(default="edgeface_xs_v1")
    enrolled_at: str = Field(..., description="ISO8601 enrollment timestamp")
    consent_at: str = Field(..., description="ISO8601 DPDP consent timestamp — must precede enrolled_at")
    status: Literal["active", "suspended"] = Field(default="active")

    @field_validator("consent_at")
    @classmethod
    def consent_before_enrollment(cls, v: str, info) -> str:
        """G8: DPDP consent must be captured before biometric enrollment."""
        enrolled = info.data.get("enrolled_at")
        if enrolled and v > enrolled:
            raise ValueError("consent_at must not be later than enrolled_at")
        return v


class EnrollRequest(BaseModel):
    """POST /enroll — G7: no face_embedding sent to cloud."""
    employee_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    embedding_version: str = Field(default="edgeface_xs_v1")
    enrolled_at: str
    consent_at: str
    device_id: str = Field(..., description="UUID generated on first launch")
    platform: Literal["android", "ios"]
    public_key: str = Field(..., description="Base64 device signing key")


class EnrollResponse(BaseModel):
    employee_id: str
    device_id: str
    status: Literal["active", "suspended"]
    enrolled_at: str


class EmployeeResponse(EmployeeBase):
    pass


# ── Device ────────────────────────────────────────────────────────────────────

class DeviceResponse(BaseModel):
    device_id: str
    employee_id: str
    platform: Literal["android", "ios"]
    public_key: str
    registered_at: str
