/**
 * frontend/src/types/TrustScore.ts
 * Re-exports from shared contracts.
 */
export type {
  TrustScoreResult,
  TrustComponents,
  TrustLog,
  TrustCategory,
} from '../../../shared/types/trust';

export {
  TrustScoreResultSchema,
  TrustComponentsSchema,
  TrustLogSchema,
  TrustCategorySchema,
  TRUST_WEIGHTS_MVP,
  WEIGHTS_VERSION,
} from '../../../shared/types/trust';
