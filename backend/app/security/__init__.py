"""
backend/app/security/
Demo security layer — Phase 1 stub only.
Phase 2: swap auth.py with real JWT/OAuth2 and rbac.py with DB-backed roles.
"""
from .auth import get_current_user, DemoUser
from .rbac import require_role

__all__ = ["get_current_user", "DemoUser", "require_role"]
