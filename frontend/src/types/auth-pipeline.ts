/**
 * frontend/src/types/auth-pipeline.ts
 * Mobile-only pipeline state enums + vision types.
 * TrustScoreResult is now imported from shared (single source of truth).
 */

// Re-export TrustScoreResult from shared so existing imports don't break
export type { TrustScoreResult, TrustCategory } from '../../../shared/types/trust';

// ── Pipeline state machine ────────────────────────────────────────────────────

export enum AuthState {
  IDLE = 'IDLE',
  DETECTING = 'DETECTING',
  ALIGNING = 'ALIGNING',
  PROCESSING_LIVENESS = 'PROCESSING_LIVENESS',
  EXTRACTING_FEATURES = 'EXTRACTING_FEATURES',
  MATCHING = 'MATCHING',
  CALCULATING_TRUST = 'CALCULATING_TRUST',
  DECISION = 'DECISION',
}

// ── Vision / geometry types (mobile-only, not in shared) ─────────────────────

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceLandmarks {
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  noseBase: { x: number; y: number };
  mouthCenter: { x: number; y: number };
  leftEar: { x: number; y: number };
  rightEar: { x: number; y: number };
}
