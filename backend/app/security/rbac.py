"""
backend/app/security/rbac.py
Phase 1 role-based access control stub.

Provides a FastAPI dependency factory `require_role(*roles)` that gates
endpoints to users with a matching role.

Phase 2: replace the DemoUser check with a real DB-backed role lookup.

Usage:
    from app.security.rbac import require_role
    from app.security.auth import DemoUser

    @router.delete("/employee/{id}")
    async def delete_employee(
        employee_id: str,
        user: DemoUser = Depends(require_role("admin")),
    ):
        ...
"""

from fastapi import Depends, HTTPException, status
from typing import Tuple

from app.security.auth import DemoUser, get_current_user


def require_role(*allowed_roles: str):
    """
    Dependency factory. Returns a FastAPI dependency that enforces role access.

    Example:
        Depends(require_role("admin", "supervisor"))
    """
    async def _check(user: DemoUser = Depends(get_current_user)) -> DemoUser:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not authorized. Required: {list(allowed_roles)}",
            )
        return user

    return _check


# Convenience pre-built dependencies
AdminOnly = Depends(require_role("admin"))
AdminOrSupervisor = Depends(require_role("admin", "supervisor"))
AnyAuthenticatedUser = Depends(require_role("admin", "supervisor", "auditor", "system"))
