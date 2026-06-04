/**
 * shared/types/audit.ts
 * Immutable audit log contract (§7.11, §13).
 * Kept in sync with backend/app/schemas/audit_schema.py
 */
import { z } from 'zod';

export const AuditActorRoleSchema = z.enum(['admin', 'supervisor', 'auditor', 'system']);
export type AuditActorRole = z.infer<typeof AuditActorRoleSchema>;

export const AuditLogSchema = z.object({
  audit_id: z.string().uuid(),
  actor_role: AuditActorRoleSchema,
  actor_id: z.string().min(1),            // user or system identifier
  action: z.string().min(1),              // e.g. 'enroll', 'sync', 'threshold_change'
  target: z.string().min(1),              // what was acted on
  before: z.record(z.unknown()).nullable(), // state before (null for creates)
  after: z.record(z.unknown()).nullable(),  // state after (null for deletes)
  at: z.string().datetime(),              // immutable timestamp
});
export type AuditLog = z.infer<typeof AuditLogSchema>;
