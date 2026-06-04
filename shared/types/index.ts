import { z } from 'zod';

// Enum representations
export const StatusEnum = z.enum(['active', 'suspended']);
export const PlatformEnum = z.enum(['android', 'ios']);
export const SyncStatusEnum = z.enum(['pending', 'synced', 'verified']);
export const LivenessModeEnum = z.enum(['passive', 'passive+active']);

// Employee Schema
export const EmployeeSchema = z.object({
  employee_id: z.string(),
  name: z.string(),
  face_embedding: z.array(z.number()).length(512),
  embedding_version: z.string(),
  enrolled_at: z.string().datetime(),
  consent_at: z.string().datetime(),
  status: StatusEnum,
});

export type Employee = z.infer<typeof EmployeeSchema>;

// Device Schema
export const DeviceSchema = z.object({
  device_id: z.string(),
  employee_id: z.string(),
  platform: PlatformEnum,
  public_key: z.string(),
  registered_at: z.string().datetime(),
});

export type Device = z.infer<typeof DeviceSchema>;

// Geo Schema
export const GeoSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  accuracy_m: z.number(),
});

// Attendance Record Schema
export const AttendanceRecordSchema = z.object({
  record_id: z.string(),
  employee_id: z.string(),
  device_id: z.string(),
  timestamp: z.string().datetime(),
  geo: GeoSchema,
  trust_score: z.number().min(0).max(100),
  face_match_score: z.number().min(0).max(1),
  liveness_score: z.number().min(0).max(1),
  liveness_mode: LivenessModeEnum,
  prev_hash: z.string(),
  record_hash: z.string(),
  sync_status: SyncStatusEnum,
});

export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

// Sync Payload Schema
export const SyncBatchSchema = z.object({
  device_id: z.string(),
  signature: z.string(),
  records: z.array(AttendanceRecordSchema),
});

export type SyncBatch = z.infer<typeof SyncBatchSchema>;
