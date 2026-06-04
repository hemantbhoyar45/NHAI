"""
backend/app/security/auth.py
Phase 1 demo stub — returns a hardcoded demo user on every request.
No login, no JWT validation. Phase 2 will replace this with real auth.

Usage:
    from app.security.auth import get_current_user, DemoUser

    @router.get("/protected")
    async def protected(user: DemoUser = Depends(get_current_user)):
        return {"actor": user.user_id, "role": user.role}
"""

from dataclasses import dataclass
from fastapi import Depends
from fastapi.security import APIKeyHeader
from typing import Optional

# Optional — accept an X-Demo-Token header so the admin dashboard can
# pass a token and we can tell different demo users apart.
_DEMO_TOKEN_HEADER = APIKeyHeader(name="X-Demo-Token", auto_error=False)

DEMO_USERS = {
    "admin-token-demo": {"user_id": "demo_admin", "role": "admin", "name": "Demo Admin"},
    "supervisor-token-demo": {"user_id": "demo_supervisor", "role": "supervisor", "name": "Demo Supervisor"},
    "auditor-token-demo": {"user_id": "demo_auditor", "role": "auditor", "name": "Demo Auditor"},
}

_DEFAULT_DEMO_USER = {"user_id": "demo_admin", "role": "admin", "name": "Demo Admin"}


@dataclass
class DemoUser:
    user_id: str
    role: str
    name: str


async def get_current_user(
    token: Optional[str] = Depends(_DEMO_TOKEN_HEADER),
) -> DemoUser:
    """
    Phase 1 stub: always succeeds. Returns user keyed from X-Demo-Token header,
    or the default admin demo user if no header is provided.
    """
    if token and token in DEMO_USERS:
        data = DEMO_USERS[token]
    else:
        data = _DEFAULT_DEMO_USER

    return DemoUser(
        user_id=data["user_id"],
        role=data["role"],
        name=data["name"],
    )
