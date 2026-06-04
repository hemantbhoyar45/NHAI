/**
 * Phase 2 MVP Mock Anomaly Detector.
 * In a real scenario, this would track the local history of the user's location,
 * time of authentication, and device to compute a localized behavior score.
 */
export const AnomalyDetector = {
    /**
     * Compute a behavior score based on local anomaly detection.
     * Returns a score between 0 and 1.
     */
    computeBehaviorScore: async (employeeId: string, currentGeo: {lat: number, lng: number}): Promise<number> => {
        // Mock logic for Phase 2 MVP
        // e.g., compare currentGeo with past check-ins.
        console.log(`[AnomalyDetector] Computing behavior score for ${employeeId}`);
        return 1.0; // Default to trusted behavior
    }
};
