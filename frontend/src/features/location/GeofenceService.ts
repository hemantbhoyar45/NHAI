import { WORKSITE_GEOFENCE } from '../../../../shared/constants/geofence';

export class GeofenceService {
  /**
   * Compares the captured coordinates against the predefined worksite radius.
   * Uses the Haversine formula to calculate the great-circle distance between two points.
   */
  static isWithinWorksite(lat: number, lng: number): boolean {
    const R = 6371e3; // Earth radius in metres
    const phi1 = (lat * Math.PI) / 180;
    const phi2 = (WORKSITE_GEOFENCE.center.lat * Math.PI) / 180;
    const deltaPhi = ((WORKSITE_GEOFENCE.center.lat - lat) * Math.PI) / 180;
    const deltaLambda = ((WORKSITE_GEOFENCE.center.lng - lng) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceMeters = R * c;

    return distanceMeters <= WORKSITE_GEOFENCE.radius_m;
  }
}
