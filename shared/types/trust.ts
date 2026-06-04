/**
 * shared/types/trust.ts
 * Trust Score types and TrustLog contract.
 * Kept in sync with backend/app/schemas/trust_schema.py
 */
import { z } from 'zod';

// ── Decision categories (§11) ─────────────────────────────────────────────────

export const TrustCategorySchema = z.enum(['HIGH_TRUST', 'ESCALATE', 'REJECT']);
export type TrustCategory = z.infer<typeof TrustCategorySchema>;

// ── Component breakdown ───────────────────────────────────────────────────────

export const TrustComponentsSchema = z.object({
  face: z.number().min(0).max(1),          // normalized face match score
  liveness: z.number().min(0).max(1),      // passive (or passive+active) liveness
  device: z.number().min(0).max(1),        // device binding trust
  behavior: z.number().min(0).max(1),      // MVP: always 1.0; Phase 2: behavioral
});
export type TrustComponents = z.infer<typeof TrustComponentsSchema>;

// ── On-device result (not sent to server directly — embedded in AttendanceRecord) ──

export const TrustScoreResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  category: TrustCategorySchema,
  components: TrustComponentsSchema,
  reasons: z.array(z.string()),
});
export type TrustScoreResult = z.infer<typeof TrustScoreResultSchema>;

// ── TrustLog (server stores; never recomputes — G6) ───────────────────────────

export const TrustLogSchema = z.object({
  log_id: z.string().uuid(),
  record_id: z.string().uuid(),
  employee_id: z.string().min(1),
  components: TrustComponentsSchema,
  weights_version: z.string().default('v1_mvp'),  // config-driven — G13
  computed_at: z.string().datetime(),
});
export type TrustLog = z.infer<typeof TrustLogSchema>;

// ── Weights (§11 — config-driven, never inline) ───────────────────────────────

export const TRUST_WEIGHTS_MVP = {
  FACE: 0.45,
  LIVENESS: 0.35,
  DEVICE: 0.20,
  BEHAVIOR: 0.0,    // Phase 2: 0.15 with renormalization
} as const;

export const WEIGHTS_VERSION = 'v1_mvp' as const;
