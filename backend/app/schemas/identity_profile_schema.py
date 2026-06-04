from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class IdentityProfileBase(BaseModel):
    employee_id: str
    devices_seen: List[str] = Field(default_factory=list)
    sites_seen: List[str] = Field(default_factory=list)
    trust_history: List[int] = Field(default_factory=list)
    typical_hours: Dict[str, Any] = Field(default_factory=dict)
    baseline_features: Dict[str, Any] = Field(default_factory=dict)

class IdentityProfileCreate(IdentityProfileBase):
    pass

class IdentityProfileResponse(IdentityProfileBase):
    pass
