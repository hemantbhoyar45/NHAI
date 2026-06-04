from fastapi import APIRouter, Depends
from typing import List

from app.schemas.identity_profile_schema import IdentityProfileResponse
from app.services.identity_profile_service import IdentityProfileService
from app.api.dependencies import get_identity_profile_service

router = APIRouter(prefix="/workforce", tags=["Workforce"])


@router.get("/profiles", response_model=List[IdentityProfileResponse])
async def list_workforce_profiles(
    service: IdentityProfileService = Depends(get_identity_profile_service),
):
    """List all workforce identity profiles (devices seen, sites, trust history)."""
    return service.list_profiles()
