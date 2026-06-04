/**
 * AttendanceLedger.ts
 * Tamper-evident offline attendance ledger (§7.6, G9).
 * Hash-chain: SHA256(prev_hash + canonical_json(fields))
 * G9: Never purge local records on unconfirmed sync.
 */
import { calculateRecordHash } from './hashChain';
import { AttendanceRecord } from '../../types/Attendance';
import { TrustScoreResult } from '../../types/auth-pipeline';
import { LEDGER_GENESIS_HASH } from '../../../../shared/constants/geofence';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

// ── DB schema ─────────────────────────────────────────────────────────────────

const CREATE_LEDGER_TABLE = `
  CREATE TABLE IF NOT EXISTS AttendanceLedger (
    record_id       TEXT PRIMARY KEY,
    employee_id     TEXT NOT NULL,
    device_id       TEXT NOT NULL,
    timestamp       TEXT NOT NULL,
    geo_lat         REAL NOT NULL,
    geo_lng         REAL NOT NULL,
    geo_acc         REAL NOT NULL,
    trust_score     INTEGER NOT NULL,
    face_match_score REAL NOT NULL DEFAULT 0,
    liveness_score  REAL NOT NULL DEFAULT 0,
    liveness_mode   TEXT NOT NULL DEFAULT 'passive',
    prev_hash       TEXT NOT NULL,
    record_hash     TEXT NOT NULL,
    sync_status     TEXT NOT NULL DEFAULT 'pending'
  );
`;

const CREATE_SYNC_META_TABLE = `
  CREATE TABLE IF NOT EXISTS SyncMeta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

// Biometric template store lives in the same DB file (see BiometricVault),
// so its table is created on the shared connection to avoid a second open.
const CREATE_BIOMETRICS_TABLE = `
  CREATE TABLE IF NOT EXISTS Biometrics (
    emp_id     TEXT PRIMARY KEY,
    name       TEXT,
    embedding  TEXT NOT NULL,
    dims       INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
`;

// Columns the current schema expects beyond the PRIMARY KEY (record_id).
// Used to migrate older DBs that were created before these columns existed.
// ALTER TABLE ADD COLUMN requires a DEFAULT when the column is NOT NULL.
const LEDGER_COLUMN_MIGRATIONS: Record<string, string> = {
  employee_id:      "TEXT NOT NULL DEFAULT ''",
  device_id:        "TEXT NOT NULL DEFAULT ''",
  timestamp:        "TEXT NOT NULL DEFAULT ''",
  geo_lat:          'REAL NOT NULL DEFAULT 0',
  geo_lng:          'REAL NOT NULL DEFAULT 0',
  geo_acc:          'REAL NOT NULL DEFAULT 0',
  trust_score:      'INTEGER NOT NULL DEFAULT 0',
  face_match_score: 'REAL NOT NULL DEFAULT 0',
  liveness_score:   'REAL NOT NULL DEFAULT 0',
  liveness_mode:    "TEXT NOT NULL DEFAULT 'passive'",
  prev_hash:        "TEXT NOT NULL DEFAULT ''",
  record_hash:      "TEXT NOT NULL DEFAULT ''",
  sync_status:      "TEXT NOT NULL DEFAULT 'pending'",
};

/**
 * Adds any columns missing from a pre-existing AttendanceLedger table.
 * CREATE TABLE IF NOT EXISTS does NOT alter an existing table, so older DBs
 * (e.g. missing `device_id`) must be migrated explicitly. Idempotent; preserves
 * existing rows (G9 — never purge local records).
 */
async function migrateLedgerSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(AttendanceLedger)'
  );
  const existing = new Set(cols.map((c) => c.name));
  for (const [name, def] of Object.entries(LEDGER_COLUMN_MIGRATIONS)) {
    if (!existing.has(name)) {
      await db.execAsync(`ALTER TABLE AttendanceLedger ADD COLUMN ${name} ${def};`);
      console.log(`[Ledger] Migrated: added missing column "${name}"`);
    }
  }
}

// Single cached connection. Opening the same DB file concurrently (e.g. from
// Promise.all on the dashboard) can crash expo-sqlite with a NullPointerException,
// so every caller shares one connection initialised exactly once.
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function openDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('netra_secure.db');
      await db.execAsync(CREATE_LEDGER_TABLE);
      await db.execAsync(CREATE_SYNC_META_TABLE);
      await db.execAsync(CREATE_BIOMETRICS_TABLE);
      await migrateLedgerSchema(db);
      return db;
    })().catch((err) => {
      // Reset so a later call can retry instead of caching a rejected promise.
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

// ── Public API ────────────────────────────────────────────────────────────────

export const AttendanceLedger = {

  /**
   * Writes a verified biometric attendance event to the local hash-chain ledger.
   * Runs entirely offline. (§7.6)
   */
  async writeSecureRecord(
    empId: string,
    deviceId: string,
    trustData: TrustScoreResult,
    location: { lat: number; lng: number; accuracy: number },
    livenessScore: number = 0.95,
    livenessMode: 'passive' | 'passive+active' = 'passive',
    faceMatchScore: number = 0,
  ): Promise<string> {
    const db = await openDb();

    // 1. Fetch prev hash — maintains the cryptographic chain
    const lastRecord = await db.getFirstAsync<{ record_hash: string }>(
      'SELECT record_hash FROM AttendanceLedger ORDER BY timestamp DESC LIMIT 1'
    );
    const prevHash = lastRecord?.record_hash ?? LEDGER_GENESIS_HASH;

    const timestamp = new Date().toISOString();
    const recordId = Crypto.randomUUID();

    // 2. Canonical record fields (all fields that are hash-protected — G9)
    const recordFields = {
      record_id: recordId,
      employee_id: empId,
      device_id: deviceId,
      timestamp,
      geo: { lat: location.lat, lng: location.lng, accuracy_m: location.accuracy },
      trust_score: trustData.score,
      face_match_score: faceMatchScore,
      liveness_score: livenessScore,
      liveness_mode: livenessMode,
    };

    // 3. Cryptographic hash chain
    const currentHash = await calculateRecordHash(prevHash, recordFields);

    // 4. Atomic write
    await db.runAsync(
      `INSERT INTO AttendanceLedger
        (record_id, employee_id, device_id, timestamp,
         geo_lat, geo_lng, geo_acc,
         trust_score, face_match_score, liveness_score, liveness_mode,
         prev_hash, record_hash, sync_status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'pending')`,
      [
        recordId, empId, deviceId, timestamp,
        location.lat, location.lng, location.accuracy,
        trustData.score, faceMatchScore, livenessScore, livenessMode,
        prevHash, currentHash,
      ]
    );

    console.log(`[Ledger] Block committed: ${currentHash.substring(0, 12)}…`);
    return recordId;
  },

  /** All records newest-first */
  async getRecords(): Promise<AttendanceLedgerRow[]> {
    const db = await openDb();
    return db.getAllAsync<AttendanceLedgerRow>(
      `SELECT record_id, employee_id, device_id, timestamp,
              geo_lat, geo_lng, geo_acc,
              trust_score, face_match_score, liveness_score, liveness_mode,
              prev_hash, record_hash, sync_status
       FROM AttendanceLedger ORDER BY timestamp DESC`
    );
  },

  /** Pending records ready to be synced */
  async getPendingRecords(): Promise<AttendanceLedgerRow[]> {
    const db = await openDb();
    return db.getAllAsync<AttendanceLedgerRow>(
      `SELECT * FROM AttendanceLedger WHERE sync_status = 'pending' ORDER BY timestamp ASC`
    );
  },

  /** Pending/synced/total counts */
  async getSyncStats(): Promise<{ pending: number; synced: number; verified: number; total: number }> {
    const db = await openDb();
    const rows = await db.getAllAsync<{ sync_status: string; cnt: number }>(
      `SELECT sync_status, COUNT(*) as cnt FROM AttendanceLedger GROUP BY sync_status`
    );
    const counts = { pending: 0, synced: 0, verified: 0, total: 0 };
    for (const r of rows) {
      const key = r.sync_status as keyof typeof counts;
      if (key in counts) counts[key] = r.cnt;
      counts.total += r.cnt;
    }
    return counts;
  },

  /**
   * Mark records as synced by their IDs.
   * G9: Only call this AFTER backend confirms via verified_ids.
   */
  async markSynced(recordIds: string[]): Promise<void> {
    if (recordIds.length === 0) return;
    const db = await openDb();
    const placeholders = recordIds.map(() => '?').join(',');
    await db.runAsync(
      `UPDATE AttendanceLedger SET sync_status = 'synced' WHERE record_id IN (${placeholders})`,
      recordIds
    );
  },

  /**
   * Mark records as verified by their IDs (backend confirmed chain integrity).
   * G9: Only call after receiving verified_ids from POST /sync response.
   */
  async markVerified(recordIds: string[]): Promise<void> {
    if (recordIds.length === 0) return;
    const db = await openDb();
    const placeholders = recordIds.map(() => '?').join(',');
    await db.runAsync(
      `UPDATE AttendanceLedger SET sync_status = 'verified' WHERE record_id IN (${placeholders})`,
      recordIds
    );
  },

  async setLastSync(iso: string): Promise<void> {
    const db = await openDb();
    await db.runAsync(
      `INSERT OR REPLACE INTO SyncMeta (key, value) VALUES ('last_sync', ?)`,
      [iso]
    );
  },

  async getLastSync(): Promise<string | null> {
    const db = await openDb();
    const row = await db.getFirstAsync<{ value: string }>(
      `SELECT value FROM SyncMeta WHERE key = 'last_sync'`
    );
    return row?.value ?? null;
  },

  /**
   * Maintenance/demo reset: wipe ALL local ledger records. Use to clear stale
   * test data so the device starts fresh for the current enrolled worker.
   * (Outside that reset, G9 applies — never purge unconfirmed records.)
   */
  async clearAll(): Promise<void> {
    const db = await openDb();
    await db.runAsync('DELETE FROM AttendanceLedger');
  },
};

// ── Row type (what comes back from SQLite) ────────────────────────────────────

export interface AttendanceLedgerRow {
  record_id: string;
  employee_id: string;
  device_id: string;
  timestamp: string;
  geo_lat: number;
  geo_lng: number;
  geo_acc: number;
  trust_score: number;
  face_match_score: number;
  liveness_score: number;
  liveness_mode: string;
  prev_hash: string;
  record_hash: string;
  sync_status: string;
}

/** Convert a ledger row to the canonical AttendanceRecord shape for syncing */
export function rowToAttendanceRecord(row: AttendanceLedgerRow): AttendanceRecord {
  return {
    record_id: row.record_id,
    employee_id: row.employee_id,
    device_id: row.device_id,
    timestamp: row.timestamp,
    geo: { lat: row.geo_lat, lng: row.geo_lng, accuracy_m: row.geo_acc },
    trust_score: row.trust_score,
    face_match_score: row.face_match_score,
    liveness_score: row.liveness_score,
    liveness_mode: row.liveness_mode as 'passive' | 'passive+active',
    prev_hash: row.prev_hash,
    record_hash: row.record_hash,
    sync_status: row.sync_status as 'pending' | 'synced' | 'verified',
  };
}
