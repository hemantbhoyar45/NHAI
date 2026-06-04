import { AttendanceRecord } from '../../types/Attendance';

/**
 * Handles conflict resolution during synchronization.
 * G9: Server is authoritative. Duplicate `record_id` pushes are idempotent.
 */
export class ConflictResolver {
  /**
   * Resolves conflicts before pushing to the server.
   * In a more complex offline-first architecture, this might handle merging edits.
   * For append-only biometric logs, we simply ensure idempotency.
   */
  static resolve(localRecords: AttendanceRecord[]): AttendanceRecord[] {
    // Append-only logs shouldn't have edits.
    // If we were pulling from server, we would deduplicate based on record_id.
    // For now, it just passes through, as idempotency is handled by the server (duplicate = no-op).
    return localRecords;
  }
}
