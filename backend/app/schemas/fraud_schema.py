"""
backend/app/schemas/fraud_schema.py
FraudFlag schemas (Phase 2 implementation — shape defined now per G1).
Mirrors shared/types/fraud.ts — G14.
G3: Fraud detection is server-side, post-sync. Never label as offline.
"""
from pydantic import BaseModel, Field
from typing import Literal, List, Optional, Any, Dict


class FraudFlagCreate(BaseModel):
    employee_id: str
    type: Literal["duplicate", "multi_device", "cross_site", "anomaly"]
    severity: Literal["low", "medium", "high", "critical"]
    related_record_ids: List[str]
    evidence: Optional[Dict[str, Any]] = None


class FraudFlagResponse(FraudFlagCreate):
    flag_id: str
    detected_at: str
    status: Literal["open", "reviewed", "dismissed"] = "open"


class FraudFlagUpdate(BaseModel):
    status: Literal["open", "reviewed", "dismissed"]
