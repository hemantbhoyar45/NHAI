import * as SQLite from 'expo-sqlite';
import { EmbeddingProtection } from '../../security/EmbeddingProtection';/**
 * Local biometric template store.
 *
 * Persists the 512-d EdgeFace embedding produced at enrollment so the
 * verification pipeline can run a 1:1 cosine match against it. No raw imagery
 * is ever stored — only the numerical vector.
 *
 * Stored in the same offline SQLite database as the attendance ledger.
 *
 * NOTE: the embedding is now stored encrypted using EmbeddingProtection,
 * which implements our mock AES-256-GCM backed by the KeystoreService.
 */

const DB_NAME = 'netra_secure.db';

async function getDb() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Biometrics (
      emp_id TEXT PRIMARY KEY,
      name TEXT,
      embedding TEXT NOT NULL,
      dims INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

export interface EnrolledWorker {
  empId: string;
  name: string;
  embedding: number[];
  createdAt: string;
}

export const BiometricVault = {
  /** Persist (or overwrite) an employee's face embedding. */
  async saveEmbedding(empId: string, embedding: number[], name = ''): Promise<void> {
    const db = await getDb();
    const createdAt = new Date().toISOString();
    const encryptedEmbedding = await EmbeddingProtection.encryptEmbedding(embedding);
    await db.runAsync(
      'INSERT OR REPLACE INTO Biometrics (emp_id, name, embedding, dims, created_at) VALUES (?, ?, ?, ?, ?)',
      [empId, name, encryptedEmbedding, embedding.length, createdAt]
    );
    console.log(`[Vault] Stored ${embedding.length}-d encrypted embedding for ${empId}`);
  },

  /** Load a specific employee's embedding, or null if not enrolled. */
  async loadEmbedding(empId: string): Promise<number[] | null> {
    const db = await getDb();
    const row: any = await db.getFirstAsync(
      'SELECT embedding FROM Biometrics WHERE emp_id = ?',
      [empId]
    );
    if (!row) return null;
    const decrypted = await EmbeddingProtection.decryptEmbedding(row.embedding);
    return Array.from(decrypted);
  },

  /**
   * Return the most recently enrolled worker (used by the attendance flow,
   * which verifies against the last person enrolled on this device), or null
   * if nobody is enrolled yet.
   */
  async getMostRecent(): Promise<EnrolledWorker | null> {
    const db = await getDb();
    const row: any = await db.getFirstAsync(
      'SELECT emp_id, name, embedding, created_at FROM Biometrics ORDER BY created_at DESC LIMIT 1'
    );
    if (!row) return null;
    const decrypted = await EmbeddingProtection.decryptEmbedding(row.embedding);
    return {
      empId: row.emp_id,
      name: row.name ?? '',
      embedding: Array.from(decrypted),
      createdAt: row.created_at,
    };
  },

  /** Whether any worker is enrolled. */
  async hasAnyEnrollment(): Promise<boolean> {
    const db = await getDb();
    const row: any = await db.getFirstAsync('SELECT COUNT(*) AS c FROM Biometrics');
    return (row?.c ?? 0) > 0;
  },

  async deleteEmbedding(empId: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM Biometrics WHERE emp_id = ?', [empId]);
  },
};
