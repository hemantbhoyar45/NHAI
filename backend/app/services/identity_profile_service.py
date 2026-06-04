from typing import Dict, Any, Optional, List
from app.repositories.identity_profile_repo import IdentityProfileRepository
from app.schemas.identity_profile_schema import IdentityProfileResponse
from app.utils import logger

class IdentityProfileService:
    def __init__(self, repo: IdentityProfileRepository):
        self._repo = repo

    def get_profile(self, employee_id: str) -> Optional[IdentityProfileResponse]:
        item = self._repo.get_profile(employee_id)
        if item:
            return IdentityProfileResponse(**item)
        return None

    def list_profiles(self) -> List[IdentityProfileResponse]:
        """Return all workforce identity profiles."""
        profiles = []
        for item in self._repo.list_profiles():
            try:
                profiles.append(IdentityProfileResponse(**item))
            except Exception as e:
                logger.warning(f"Skipping malformed identity profile: {e}")
        return profiles

    def upsert_profile(self, employee_id: str, record: Dict[str, Any]) -> None:
        """
        Update devices_seen, sites_seen, trust_history, typical_hours based on new record.
        """
        try:
            profile = self._repo.get_profile(employee_id)
            if not profile:
                profile = {
                    "employee_id": employee_id,
                    "devices_seen": [],
                    "sites_seen": [],
                    "trust_history": [],
                    "typical_hours": {},
                    "baseline_features": {}
                }

            device_id = record.get("device_id")
            if device_id and device_id not in profile["devices_seen"]:
                profile["devices_seen"].append(device_id)

            # Simple mock of site derived from geo
            geo = record.get("geo", {})
            if geo:
                # e.g., round lat/lng to 2 decimal places to represent a site
                site_key = f"{round(geo.get('lat', 0), 2)},{round(geo.get('lng', 0), 2)}"
                if site_key not in profile["sites_seen"]:
                    profile["sites_seen"].append(site_key)

            trust_score = record.get("trust_score")
            if trust_score is not None:
                profile["trust_history"].append(trust_score)
                # Keep only last 10
                profile["trust_history"] = profile["trust_history"][-10:]

            self._repo.put_profile(profile)
            logger.info(f"Upserted identity profile for {employee_id}")
        except Exception as e:
            logger.error(f"Failed to upsert identity profile: {e}")
