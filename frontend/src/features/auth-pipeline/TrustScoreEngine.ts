import { TrustScoreResult } from '../../types/auth-pipeline';

export const TRUST_THRESHOLDS = {
  FACE_SIMILARITY_BASE: 0.36, // EdgeFace calibrated threshold
  ACCEPT_BAND: 80,
  REJECT_BAND: 60,
};

export const TRUST_WEIGHTS = {
  FACE: 0.45,
  LIVENESS: 0.35,
  DEVICE: 0.20,
};

/**
 * Normalizes a cosine similarity score around the calibrated threshold.
 */
function mapToScore(faceSimilarity: number, threshold: number): number {
  if (faceSimilarity < threshold) {
    // Punish heavily if below threshold
    return Math.max(0, (faceSimilarity / threshold) * 0.5);
  }
  // Reward linearly above threshold
  const score = 0.5 + ((faceSimilarity - threshold) / (1 - threshold)) * 0.5;
  return Math.min(1, score);
}

export const calculateTrust = (
  faceSimilarity: number,
  livenessScore: number,
  deviceTrust: number
): TrustScoreResult => {
  const normalizedFace = mapToScore(faceSimilarity, TRUST_THRESHOLDS.FACE_SIMILARITY_BASE);

  const score = Math.round(
    100 * (
      TRUST_WEIGHTS.FACE * normalizedFace +
      TRUST_WEIGHTS.LIVENESS * livenessScore +
      TRUST_WEIGHTS.DEVICE * deviceTrust
    )
  );

  let category: 'HIGH_TRUST' | 'ESCALATE' | 'REJECT';
  if (score >= TRUST_THRESHOLDS.ACCEPT_BAND) {
    category = 'HIGH_TRUST';
  } else if (score >= TRUST_THRESHOLDS.REJECT_BAND) {
    category = 'ESCALATE';
  } else {
    category = 'REJECT';
  }

  const reasons: string[] = [];
  if (normalizedFace < 0.6) reasons.push('Low face similarity');
  if (livenessScore < 0.8) reasons.push('Borderline liveness');
  if (deviceTrust < 1.0) reasons.push('Untrusted or newly bound device');

  return {
    score,
    category,
    reasons
  };
};
