import { AttendanceRecord } from '../../../../shared/types';
import { openDb } from '../ledger/AttendanceLedger';

// All callers share the ledger's single cached connection. Opening
// 'netra_secure.db' on a second connection concurrently crashes expo-sqlite
// with a NullPointerException in prepareAsync (see AttendanceLedger.openDb).
export const SyncRepository = {
  async getPendingRecords(): Promise<AttendanceRecord[]> {
    const db = await openDb();

    const result: any[] = await db.getAllAsync(
      "SELECT * FROM AttendanceLedger WHERE sync_status = 'pending'"
    );

    return result.map(row => ({
      record_id: row.record_id,
      employee_id: row.employee_id,
      // Use ?? (not ||) so a legitimately-hashed 0 is NOT rewritten to a default —
      // these exact values are what record_hash was computed over; mutating them
      // here would make the backend's hash verification reject the record.
      device_id: row.device_id ?? 'unknown_device',
      timestamp: row.timestamp,
      geo: {
        lat: row.geo_lat,
        lng: row.geo_lng,
        accuracy_m: row.geo_acc
      },
      trust_score: row.trust_score,
      face_match_score: row.face_match_score ?? 0,
      liveness_score: row.liveness_score ?? 0,
      liveness_mode: row.liveness_mode as 'passive' | 'passive+active',
      prev_hash: row.prev_hash,
      record_hash: row.record_hash,
      sync_status: row.sync_status as 'pending' | 'synced' | 'verified',
    }));
  },

  async markAsVerified(verifiedIds: string[]): Promise<void> {
    if (verifiedIds.length === 0) return;

    const db = await openDb();

    // Create placeholders for IN clause
    const placeholders = verifiedIds.map(() => '?').join(',');

    await db.runAsync(
      `UPDATE AttendanceLedger SET sync_status = 'verified' WHERE record_id IN (${placeholders})`,
      verifiedIds
    );
  },

  async purgeVerifiedRecords(): Promise<void> {
    const db = await openDb();
    await db.runAsync("DELETE FROM AttendanceLedger WHERE sync_status = 'verified'");
  }
};
