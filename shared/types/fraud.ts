/**
 * shared/types/fraud.ts
 * FraudFlag shape defined now (Phase 2 implementation).
 * Kept in sync with backend/app/schemas/fraud_schema.py
 * G1: Phase 2 code — structure only, not wired yet.
 */
import { z } from 'zod';

export const FraudFlagTypeSchema = z.enum([
  'duplicate',        // same worker, same time window, different records
  'multi_device',     // same worker authenticated on multiple devices
  'cross_site',       // worker at two geographically impossible sites
  'anomaly',          // behavioral anomaly (pattern deviation)
]);
export type FraudFlagType = z.infer<typeof FraudFlagTypeSchema>;

export const FraudSeveritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type FraudSeverity = z.infer<typeof FraudSeveritySchema>;

export const FraudFlagStatusSchema = z.enum(['open', 'reviewed', 'dismissed']);
export type FraudFlagStatus = z.infer<typeof FraudFlagStatusSchema>;

export const FraudFlagSchema = z.object({
  flag_id: z.string().uuid(),
  employee_id: z.string().min(1),
  type: FraudFlagTypeSchema,
  severity: FraudSeveritySchema,
  related_record_ids: z.array(z.string().uuid()),
  detected_at: z.string().datetime(),
  status: FraudFlagStatusSchema,
  evidence: z.record(z.unknown()).optional(),  // geo diff, time diff, etc.
});
export type FraudFlag = z.infer<typeof FraudFlagSchema>;
