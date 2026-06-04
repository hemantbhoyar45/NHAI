/**
 * shared/types/employee.ts
 * Single source of truth for Employee and Device data contracts.
 * Kept in sync with backend/app/schemas/employee_schema.py
 */
import { z } from 'zod';

// ── Employee ─────────────────────────────────────────────────────────────────

export const EmployeeStatusSchema = z.enum(['active', 'suspended']);
export type EmployeeStatus = z.infer<typeof EmployeeStatusSchema>;

export const EmployeeSchema = z.object({
  employee_id: z.string().min(1),           // org-issued PK
  name: z.string().min(1),
  embedding_version: z.string().default('edgeface_xs_v1'),
  enrolled_at: z.string().datetime(),       // ISO8601
  consent_at: z.string().datetime(),        // DPDP — must precede enrolled_at
  status: EmployeeStatusSchema,
  // face_embedding is NEVER sent to/from cloud — device-only encrypted store
});
export type Employee = z.infer<typeof EmployeeSchema>;

/** Payload sent to POST /enroll (no embedding — device keeps it) */
export const EnrollRequestSchema = z.object({
  employee_id: z.string().min(1),
  name: z.string().min(1),
  embedding_version: z.string().default('edgeface_xs_v1'),
  enrolled_at: z.string().datetime(),
  consent_at: z.string().datetime(),
  device_id: z.string().uuid(),
  platform: z.enum(['android', 'ios']),
  public_key: z.string().min(1),           // device signing key (base64)
});
export type EnrollRequest = z.infer<typeof EnrollRequestSchema>;

export const EnrollResponseSchema = z.object({
  employee_id: z.string(),
  device_id: z.string().uuid(),
  status: EmployeeStatusSchema,
  enrolled_at: z.string().datetime(),
});
export type EnrollResponse = z.infer<typeof EnrollResponseSchema>;

// ── Device ───────────────────────────────────────────────────────────────────

export const DevicePlatformSchema = z.enum(['android', 'ios']);
export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;

export const DeviceSchema = z.object({
  device_id: z.string().uuid(),
  employee_id: z.string().min(1),
  platform: DevicePlatformSchema,
  public_key: z.string().min(1),
  registered_at: z.string().datetime(),
});
export type Device = z.infer<typeof DeviceSchema>;
