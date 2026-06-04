import * as SQLite from 'expo-sqlite';
import { AttendanceRecord } from '../../../../shared/types';

export const SyncRepository = {
  async getPendingRecords(): Promise<AttendanceRecord[]> {
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    // Ensure table exists (safeguard)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS AttendanceLedger (
        record_id TEXT PRIMARY KEY,
        employee_id TEXT,
        device_id TEXT,
        timestamp TEXT,
        geo_lat REAL,
        geo_lng REAL,
        geo_acc REAL,
        trust_score INTEGER,
        face_match_score REAL,
        liveness_score REAL,
        liveness_mode TEXT,
        prev_hash TEXT,
        record_hash TEXT,
        sync_status TEXT
      );
    `);

    const result: any[] = await db.getAllAsync(
      "SELECT * FROM AttendanceLedger WHERE sync_status = 'pending'"
    );

    return result.map(row => ({
      record_id: row.record_id,
      employee_id: row.employee_id,
      device_id: row.device_id || 'unknown_device',
      timestamp: row.timestamp,
      geo: {
        lat: row.geo_lat,
        lng: row.geo_lng,
        accuracy_m: row.geo_acc
      },
      trust_score: row.trust_score,
      face_match_score: row.face_match_score || 0.99, // default if missing from old table
      liveness_score: row.liveness_score || 0.95,
      liveness_mode: row.liveness_mode as 'passive' | 'passive+active',
      prev_hash: row.prev_hash,
      record_hash: row.record_hash,
      sync_status: row.sync_status as 'pending' | 'synced' | 'verified',
    }));
  },

  async markAsVerified(verifiedIds: string[]): Promise<void> {
    if (verifiedIds.length === 0) return;
    
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    
    // Create placeholders for IN clause
    const placeholders = verifiedIds.map(() => '?').join(',');
    
    await db.runAsync(
      `UPDATE AttendanceLedger SET sync_status = 'verified' WHERE record_id IN (${placeholders})`,
      verifiedIds
    );
  },
  
  async purgeVerifiedRecords(): Promise<void> {
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    await db.runAsync("DELETE FROM AttendanceLedger WHERE sync_status = 'verified'");
  }
};
