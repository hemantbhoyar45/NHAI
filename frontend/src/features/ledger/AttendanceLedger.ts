import { calculateRecordHash } from './hashChain';
import { AttendanceRecord } from '../../types/Attendance';
import { TrustScoreResult } from '../../types/auth-pipeline';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

export const AttendanceLedger = {
  /**
   * Writes a verified biometric attendance event to the local hash-chain ledger.
   * Runs entirely offline.
   */
  async writeSecureRecord(empId: string, trustData: TrustScoreResult, location: { lat: number, lng: number, accuracy: number }) {
    console.log(`[Ledger] Initiating secure write for ${empId}...`);
    
    try {
      const db = await SQLite.openDatabaseAsync('netra_secure.db');
      
      // 1. Fetch previous hash to maintain the cryptographically linked chain
      const lastRecord: any = await db.getFirstAsync(
        'SELECT record_hash FROM AttendanceLedger ORDER BY timestamp DESC LIMIT 1'
      );
      const prevHash = lastRecord ? lastRecord.record_hash : 'genesis_hash_0000000000';
      
      const timestamp = new Date().toISOString();
      const recordId = Crypto.randomUUID();

      // 2. Prepare Canonical Data
      const recordFields = {
        record_id: recordId,
        employee_id: empId,
        device_id: 'pending_device_binding', // Will be replaced in Phase 4
        timestamp,
        geo: location,
        trust_score: trustData.score,
        liveness_score: 0.95, // Normally passed from state
        liveness_mode: 'passive'
      };

      // 3. Cryptographically sign the block
      const currentHash = await calculateRecordHash(prevHash, recordFields);

      // 4. Atomic Write to SQLite
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS AttendanceLedger (
          record_id TEXT PRIMARY KEY,
          employee_id TEXT,
          timestamp TEXT,
          geo_lat REAL,
          geo_lng REAL,
          geo_acc REAL,
          trust_score INTEGER,
          prev_hash TEXT,
          record_hash TEXT,
          sync_status TEXT
        );
      `);

      await db.runAsync(`
        INSERT INTO AttendanceLedger 
        (record_id, employee_id, timestamp, geo_lat, geo_lng, geo_acc, trust_score, prev_hash, record_hash, sync_status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        recordId, empId, timestamp, location.lat, location.lng, location.accuracy, 
        trustData.score, prevHash, currentHash, 'pending'
      ]);

      console.log(`[Ledger] Successfully committed Block: ${currentHash.substring(0, 8)}...`);
      return recordId;
      
    } catch (error) {
      console.error("[Ledger] FAILED TO WRITE SECURE RECORD:", error);
      throw error;
    }
  }
};
