/**
 * shared/types/attendance.ts
 * Single source of truth for AttendanceRecord contract.
 * Kept in sync with backend/app/schemas/attendance_schema.py
 */
import { z } from 'zod';

// ── Geo ──────────────────────────────────────────────────────────────────────

export const GeoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy_m: z.number().nonnegative(),
});
export type Geo = z.infer<typeof GeoSchema>;

// ── Liveness ─────────────────────────────────────────────────────────────────

export const LivenessModeSchema = z.enum(['passive', 'passive+active']);
export type LivenessMode = z.infer<typeof LivenessModeSchema>;

// ── Sync status ───────────────────────────────────────────────────────────────

export const SyncStatusSchema = z.enum(['pending', 'synced', 'verified']);
export type SyncStatus = z.infer<typeof SyncStatusSchema>;

// ── AttendanceRecord ──────────────────────────────────────────────────────────

export const AttendanceRecordSchema = z.object({
  record_id: z.string().uuid(),
  employee_id: z.string().min(1),
  device_id: z.string().min(1),
  timestamp: z.string().datetime(),         // device clock ISO8601
  geo: GeoSchema,
  trust_score: z.number().int().min(0).max(100),
  face_match_score: z.number().min(0).max(1),
  liveness_score: z.number().min(0).max(1),
  liveness_mode: LivenessModeSchema,
  prev_hash: z.string().min(1),            // hash-chain link
  record_hash: z.string().min(1),          // SHA256(prev_hash + canonical(fields))
  sync_status: SyncStatusSchema,
});
export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

// ── Sync batch (mobile → POST /sync) ─────────────────────────────────────────

export const SyncBatchItemSchema = AttendanceRecordSchema;
export type SyncBatchItem = z.infer<typeof SyncBatchItemSchema>;

export const SyncRequestSchema = z.object({
  device_id: z.string().min(1),
  batch_signature: z.string().min(1),      // device signs the batch
  records: z.array(SyncBatchItemSchema).min(1),
});
export type SyncRequest = z.infer<typeof SyncRequestSchema>;

export const SyncResponseSchema = z.object({
  verified_ids: z.array(z.string().uuid()),
  rejected_ids: z.array(z.string().uuid()),
  chain_valid: z.boolean(),
});
export type SyncResponse = z.infer<typeof SyncResponseSchema>;

// ── Query params ──────────────────────────────────────────────────────────────

export const AttendanceQuerySchema = z.object({
  employee_id: z.string().optional(),
  from_date: z.string().datetime().optional(),
  to_date: z.string().datetime().optional(),
  sync_status: SyncStatusSchema.optional(),
  limit: z.number().int().min(1).max(500).default(50),
});
export type AttendanceQuery = z.infer<typeof AttendanceQuerySchema>;
