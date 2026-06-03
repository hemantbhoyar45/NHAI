export enum AuthState {
  IDLE = 'IDLE',
  DETECTING = 'DETECTING',
  ALIGNING = 'ALIGNING',
  PROCESSING_LIVENESS = 'PROCESSING_LIVENESS',
  EXTRACTING_FEATURES = 'EXTRACTING_FEATURES',
  MATCHING = 'MATCHING',
  CALCULATING_TRUST = 'CALCULATING_TRUST',
  DECISION = 'DECISION'
}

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

export interface TrustScoreResult {
  score: number;
  category: 'HIGH_TRUST' | 'ESCALATE' | 'REJECT';
  reasons: string[];
}
