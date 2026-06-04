"""
backend/app/models/employee.py
DynamoDB item shapes for Employee and Device tables.
These are the raw dicts written/read from DynamoDB — not API schemas.
"""
from typing import TypedDict, Literal, Optional


class EmployeeItem(TypedDict):
    """DynamoDB item for the Employees table. PK = employee_id."""
    employee_id: str
    name: str
    embedding_version: str
    enrolled_at: str       # ISO8601
    consent_at: str        # ISO8601 — DPDP (G8)
    status: Literal["active", "suspended"]
    # face_embedding is NEVER stored in cloud (G7)


class DeviceItem(TypedDict):
    """DynamoDB item for the Devices table. PK = device_id."""
    device_id: str
    employee_id: str
    platform: Literal["android", "ios"]
    public_key: str        # base64 — used to verify batch signatures
    registered_at: str     # ISO8601
