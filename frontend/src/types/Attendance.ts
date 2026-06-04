/**
 * frontend/src/types/Attendance.ts
 * Re-exports from shared contracts. Use shared types directly going forward.
 * Kept for backward compatibility with existing imports.
 */
export type {
  AttendanceRecord,
  Geo,
  LivenessMode,
  SyncStatus,
  SyncBatchItem,
  SyncRequest,
  SyncResponse,
  AttendanceQuery,
} from '../../../shared/types/attendance';

export {
  AttendanceRecordSchema,
  GeoSchema,
  SyncRequestSchema,
  SyncResponseSchema,
  SyncStatusSchema,
  LivenessModeSchema,
} from '../../../shared/types/attendance';
