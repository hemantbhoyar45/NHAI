import * as SQLite from 'expo-sqlite';

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
    return R * c; // Distance in km
}

export const AnomalyDetector = {
    /**
     * Compute a behavior score based on local anomaly detection.
     * Returns a score between 0 and 1.
     */
    computeBehaviorScore: async (employeeId: string, currentGeo: {lat: number, lng: number}): Promise<number> => {
        console.log(`[AnomalyDetector] Computing behavior score for ${employeeId}`);
        try {
            const db = await SQLite.openDatabaseAsync('netra_secure.db');
            
            // Fetch last 10 records for this employee to establish a local baseline
            const history: any[] = await db.getAllAsync(
                'SELECT geo_lat, geo_lng, timestamp FROM AttendanceLedger WHERE employee_id = ? ORDER BY timestamp DESC LIMIT 10',
                [employeeId]
            );

            if (!history || history.length === 0) {
                return 1.0; // No history to compare against, assume trusted
            }

            let distanceScore = 1.0;
            let timeScore = 1.0;

            // 1. Spatial Anomaly: Are they near their usual spots?
            let minDistance = Number.MAX_VALUE;
            for (const record of history) {
                if (record.geo_lat && record.geo_lng) {
                    const dist = haversineDistance(currentGeo.lat, currentGeo.lng, record.geo_lat, record.geo_lng);
                    if (dist < minDistance) minDistance = dist;
                }
            }

            // If the closest past check-in is > 50km away, penalize
            if (minDistance > 50) {
                distanceScore = 0.5; // Steep penalty for new location
            } else if (minDistance > 10) {
                distanceScore = 0.8; // Minor penalty
            }

            // 2. Temporal Anomaly: Are they checking in at an unusual hour?
            const currentHour = new Date().getHours();
            let unusualHourCount = 0;
            
            for (const record of history) {
                const pastHour = new Date(record.timestamp).getHours();
                // If current check-in is more than 4 hours off their usual window
                if (Math.abs(currentHour - pastHour) > 4 && Math.abs(currentHour - pastHour) < 20) {
                    unusualHourCount++;
                }
            }

            // If more than half of past check-ins were at a vastly different time
            if (unusualHourCount > history.length / 2) {
                timeScore = 0.7;
            }

            const finalBehaviorScore = (distanceScore + timeScore) / 2.0;
            console.log(`[AnomalyDetector] Score calculated: ${finalBehaviorScore} (Dist: ${minDistance.toFixed(2)}km)`);
            return finalBehaviorScore;

        } catch (error) {
            console.error('[AnomalyDetector] Failed to compute behavior score', error);
            return 1.0; // Fail open locally, let server handle strict fraud
        }
    }
};
