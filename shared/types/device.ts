/**
 * shared/types/device.ts
 * Device binding contract.
 * Kept in sync with backend/app/schemas/employee_schema.py (Device section)
 */
import { z } from 'zod';

export const DevicePlatformSchema = z.enum(['android', 'ios']);
export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;

export const DeviceSchema = z.object({
  device_id: z.string().uuid(),
  employee_id: z.string().min(1),
  platform: DevicePlatformSchema,
  public_key: z.string().min(1),          // base64 — used for batch signing
  registered_at: z.string().datetime(),
});
export type Device = z.infer<typeof DeviceSchema>;

/** What gets stored in device secure storage */
export const DeviceLocalSchema = z.object({
  device_id: z.string().uuid(),
  private_key: z.string().min(1),         // NEVER leaves device
  registered_at: z.string().datetime(),
  employee_id: z.string().min(1),
});
export type DeviceLocal = z.infer<typeof DeviceLocalSchema>;
