export const TRUST_WEIGHTS = {
  w_face: 0.45,
  w_liveness: 0.35,
  w_device: 0.20,
  w_behavior: 0.0, // Phase 2
};

export const TRUST_BANDS = {
  ACCEPT: 80,
  BORDERLINE: 60, // 60-79 triggers active liveness
  REJECT: 60, // < 60 rejects
};

export const EDGEFACE_CALIBRATED_THRESHOLD = 0.36;
