/**
 * shared/types/identityProfile.ts
 * Workforce Identity Profile contract (§7.9).
 * Per-worker behavioral baseline — NOT a "Digital Twin" (G5).
 * Kept in sync with backend/app/schemas/identity_profile_schema.py
 */
import { z } from 'zod';

export const WorksitePatternSchema = z.object({
  site_id: z.string(),
  visit_count: z.number().int().nonnegative(),
  last_seen: z.string().datetime(),
});
export type WorksitePattern = z.infer<typeof WorksitePatternSchema>;

export const TrustHistoryPointSchema = z.object({
  date: z.string().datetime(),
  avg_trust_score: z.number().int().min(0).max(100),
  auth_count: z.number().int().nonnegative(),
});
export type TrustHistoryPoint = z.infer<typeof TrustHistoryPointSchema>;

export const IdentityProfileSchema = z.object({
  employee_id: z.string().min(1),
  devices_seen: z.array(z.string().uuid()),       // device_ids seen for this worker
  sites_seen: z.array(WorksitePatternSchema),
  typical_hours: z.object({
    start_hour: z.number().int().min(0).max(23),  // local time
    end_hour: z.number().int().min(0).max(23),
  }).optional(),
  trust_history: z.array(TrustHistoryPointSchema),
  anomaly_flags: z.number().int().nonnegative(),  // count of open anomalies
  last_updated: z.string().datetime(),
});
export type IdentityProfile = z.infer<typeof IdentityProfileSchema>;
