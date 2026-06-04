/**
 * shared/constants/trustBands.ts
 * Trust Score decision bands and weights (§11).
 * G13: All thresholds/weights live here — never inline literals.
 *
 * These are the MVP defaults. Tune on labeled genuine/impostor data
 * and record rationale in docs/trust-score.md.
 */

/** Trust score decision bands (§11) */
export const TRUST_BANDS = {
  /** >= ACCEPT → HIGH_TRUST: attendance recorded, no further challenge */
  ACCEPT: 80,
  /** >= ESCALATE and < ACCEPT → trigger active liveness challenge */
  ESCALATE: 60,
  /** < ESCALATE → REJECT */
  REJECT: 0,
} as const;

/** MVP weights (§11 table). w_behavior = 0 until Phase 2. */
export const TRUST_WEIGHTS = {
  FACE: 0.45,
  LIVENESS: 0.35,
  DEVICE: 0.20,
  BEHAVIOR: 0.0,    // Phase 2: set to 0.15 and renormalize FACE/LIVENESS/DEVICE
} as const;

/** EdgeFace cosine similarity threshold (§7.4). Re-tune on held-out set. */
export const FACE_SIMILARITY_THRESHOLD = 0.36;

/** Liveness borderline band — scores in this range trigger active escalation (§7.3) */
export const LIVENESS_BORDERLINE = {
  LOW: 0.5,
  HIGH: 0.75,
} as const;

/** Weights config version — stored with every TrustLog so bands are replayable */
export const WEIGHTS_VERSION = 'v1_mvp' as const;
