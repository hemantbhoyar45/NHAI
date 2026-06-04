import math
from typing import List, Dict, Any
from app.repositories.fraud_repo import FraudRepository
from app.services.anomaly_service import AnomalyService
from app.schemas.fraud_schema import FraudFlagCreate, FraudFlagResponse
from app.utils import logger
from datetime import datetime

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance in kilometers between two points on the earth."""
    R = 6371.0 # Earth radius in kilometers
    
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c

class FraudService:
    def __init__(self, repo: FraudRepository, anomaly_service: AnomalyService):
        self._repo = repo
        self._anomaly_service = anomaly_service
        # In memory mock for recent records window to test duplicates/cross-site
        self._recent_records: List[Dict[str, Any]] = []

    def process_records(self, records: List[Dict[str, Any]], profile_service) -> None:
        """
        Post-sync analysis for fraud detection.
        """
        for record in records:
            employee_id = record.get("employee_id")
            
            # Update Identity Profile
            profile_service.upsert_profile(employee_id, record)
            
            # Anomaly Check
            profile = profile_service.get_profile(employee_id)
            if profile:
                baseline = self._anomaly_service.build_baseline(profile.model_dump())
                is_anomalous, evidence = self._anomaly_service.detect_anomaly(record, baseline)
                if is_anomalous:
                    self._create_flag({
                        "employee_id": employee_id,
                        "type": "anomaly",
                        "severity": "medium",
                        "related_record_ids": [record.get("record_id")],
                        "evidence": evidence
                    })
            
            # Multi-device & Duplicate & Impossible Travel checks
            recent_for_emp = [r for r in self._recent_records if r.get("employee_id") == employee_id]
            
            for past_record in recent_for_emp:
                time_diff_seconds = abs((datetime.fromisoformat(record["timestamp"]) - datetime.fromisoformat(past_record["timestamp"])).total_seconds())
                
                # Simple duplicate check (same device, within 60 seconds)
                if past_record.get("device_id") == record.get("device_id") and time_diff_seconds < 60:
                    self._create_flag({
                        "employee_id": employee_id,
                        "type": "duplicate",
                        "severity": "low",
                        "related_record_ids": [past_record.get("record_id"), record.get("record_id")],
                        "evidence": {"time_diff_seconds": time_diff_seconds}
                    })

                # Multi-device check
                if past_record.get("device_id") != record.get("device_id"):
                    self._create_flag({
                        "employee_id": employee_id,
                        "type": "multi_device",
                        "severity": "high",
                        "related_record_ids": [past_record.get("record_id"), record.get("record_id")],
                        "evidence": {"devices": [past_record.get("device_id"), record.get("device_id")]}
                    })
                
                # Cross-site impossible travel check
                geo1 = record.get("geo")
                geo2 = past_record.get("geo")
                if geo1 and geo2 and time_diff_seconds > 0:
                    distance_km = haversine_distance(geo1.get("lat", 0), geo1.get("lng", 0), geo2.get("lat", 0), geo2.get("lng", 0))
                    speed_kmh = distance_km / (time_diff_seconds / 3600.0)
                    
                    # If speed exceeds 1000 km/h (impossible commercial travel speed)
                    if speed_kmh > 1000:
                         self._create_flag({
                            "employee_id": employee_id,
                            "type": "cross_site",
                            "severity": "critical",
                            "related_record_ids": [past_record.get("record_id"), record.get("record_id")],
                            "evidence": {
                                "distance_km": distance_km,
                                "time_diff_hours": time_diff_seconds / 3600.0,
                                "speed_kmh": speed_kmh
                            }
                        })

            self._recent_records.append(record)
            # Keep only last 100 for memory
            self._recent_records = self._recent_records[-100:]

    def _create_flag(self, flag_data: Dict[str, Any]) -> None:
        try:
            self._repo.put_flag(flag_data)
            logger.info(f"Fraud flag created for {flag_data['employee_id']} - {flag_data['type']}")
        except Exception as e:
            logger.error(f"Failed to create fraud flag: {e}")

    def list_flags(self) -> List[FraudFlagResponse]:
        items = self._repo.scan_open_flags()
        return [FraudFlagResponse(**item) for item in items]

    def update_flag(self, flag_id: str, status: str) -> FraudFlagResponse:
        item = self._repo.update_flag_status(flag_id, status)
        if not item:
            raise ValueError("Flag not found")
        return FraudFlagResponse(**item)
