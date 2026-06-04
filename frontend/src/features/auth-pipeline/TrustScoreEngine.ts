/**
 * TrustScoreEngine.ts
 * Deterministic trust score computation (§11).
 * G6: Authoritative on-device — server stores, never recomputes.
 * G13: All weights/thresholds from shared constants, never inline.
 */
import { TrustScoreResult } from '../../types/auth-pipeline';
import {
  TRUST_BANDS,
  TRUST_WEIGHTS,
  FACE_SIMILARITY_THRESHOLD,
  WEIGHTS_VERSION,
} from '../../../../shared/constants/trustBands';

// Re-export so other modules can import thresholds from one place
export { TRUST_BANDS, TRUST_WEIGHTS, FACE_SIMILARITY_THRESHOLD };

/**
 * Maps a raw cosine similarity value to a 0–1 normalized face score.
 * Below threshold: penalized heavily; above: linear reward up to 1.
 */
function normalizeFaceScore(similarity: number, threshold: number): number {
  'worklet';
  if (similarity < threshold) {
    return Math.max(0, (similarity / threshold) * 0.5);
  }
  return Math.min(1, 0.5 + ((similarity - threshold) / (1 - threshold)) * 0.5);
}

/**
 * Computes the deterministic §11 Trust Score.
 * All inputs 0–1. Returns score 0–100 + category + component breakdown.
 *
 * @param faceSimilarity  Cosine similarity from EdgeFace 1:1 match
 * @param livenessScore   Passive (or passive+active) liveness probability
 * @param deviceTrust     1.0 = fully bound device; lower if recently re-bound
 * @param behaviorScore   Phase 2: behaviorScore from AnomalyDetector; MVP = 1.0
 */
export const calculateTrust = (
  faceSimilarity: number,
  livenessScore: number,
  deviceTrust: number,
  behaviorScore: number = 1.0,
): TrustScoreResult => {
  'worklet';

  const normalizedFace = normalizeFaceScore(faceSimilarity, FACE_SIMILARITY_THRESHOLD);

  const score = Math.round(
    100 * (
      TRUST_WEIGHTS.FACE      * normalizedFace  +
      TRUST_WEIGHTS.LIVENESS  * livenessScore   +
      TRUST_WEIGHTS.DEVICE    * deviceTrust      +
      TRUST_WEIGHTS.BEHAVIOR  * behaviorScore
    )
  );

  // HARD IDENTITY GATE: a face whose cosine similarity is below the match
  // threshold is NOT the enrolled person — reject outright, regardless of how
  // high liveness/device/behavior push the blended score. Identity must gate the
  // decision; otherwise a *live impostor* (different person, real face) lands in
  // the ESCALATE band and the active-liveness challenge would wave them through.
  const faceMatched = faceSimilarity >= FACE_SIMILARITY_THRESHOLD;

  let category: 'HIGH_TRUST' | 'ESCALATE' | 'REJECT';
  if (!faceMatched) {
    category = 'REJECT';
  } else if (score >= TRUST_BANDS.ACCEPT) {
    category = 'HIGH_TRUST';
  } else if (score >= TRUST_BANDS.ESCALATE) {
    category = 'ESCALATE';
  } else {
    category = 'REJECT';
  }

  const reasons: string[] = [];
  if (!faceMatched)          reasons.push('Face does not match enrolled identity');
  if (normalizedFace < 0.6)  reasons.push('Low face similarity');
  if (livenessScore < 0.75)  reasons.push('Borderline liveness score');
  if (deviceTrust < 1.0)     reasons.push('Untrusted or newly bound device');
  if (behaviorScore < 0.7)   reasons.push('Behavioral anomaly detected');

  return {
    score,
    category,
    components: {
      face: normalizedFace,
      liveness: livenessScore,
      device: deviceTrust,
      behavior: behaviorScore,
    },
    reasons,
  };
};
