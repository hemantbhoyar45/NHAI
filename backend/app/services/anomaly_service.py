from typing import Dict, Any, Tuple
from app.utils import logger

class AnomalyService:
    @staticmethod
    def build_baseline(profile: Dict[str, Any]) -> Dict[str, Any]:
        """
        Extract baseline logic.
        """
        return {
            "known_devices": profile.get("devices_seen", []),
            "known_sites": profile.get("sites_seen", [])
        }

    @staticmethod
    def detect_anomaly(record: Dict[str, Any], baseline: Dict[str, Any]) -> Tuple[bool, Dict[str, Any]]:
        """
        Flag 'right face, wrong pattern' cases.
        Returns (is_anomalous, evidence).
        """
        evidence = {}
        is_anomalous = False

        device_id = record.get("device_id")
        if device_id and device_id not in baseline.get("known_devices", []):
            evidence["new_device"] = device_id
            is_anomalous = True

        geo = record.get("geo", {})
        if geo:
            site_key = f"{round(geo.get('lat', 0), 2)},{round(geo.get('lng', 0), 2)}"
            if baseline.get("known_sites") and site_key not in baseline.get("known_sites", []):
                evidence["new_site"] = site_key
                is_anomalous = True

        return is_anomalous, evidence
