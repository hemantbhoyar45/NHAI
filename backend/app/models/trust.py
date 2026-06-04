"""
backend/app/models/trust.py
DynamoDB item shape for TrustLog table.
"""
from typing import TypedDict


class TrustComponentsItem(TypedDict):
    face: float
    liveness: float
    device: float
    behavior: float


class TrustLogItem(TypedDict):
    """DynamoDB item for the TrustLogs table. PK = log_id."""
    log_id: str
    record_id: str
    employee_id: str
    components: TrustComponentsItem
    weights_version: str
    computed_at: str
