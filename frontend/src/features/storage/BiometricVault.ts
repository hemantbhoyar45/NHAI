import * as Crypto from 'expo-crypto';
// Assuming a hypothetical SQLCipher wrapper or expo-sqlite with SQLCipher support
import * as SQLite from 'expo-sqlite'; 
import * as SecureStore from 'expo-secure-store'; // Use for KeyStore

const DB_KEY_TAG = 'netra_db_encryption_key';

export const BiometricVault = {
  async getEncryptionKey(): Promise<string> {
    let key = await SecureStore.getItemAsync(DB_KEY_TAG);
    if (!key) {
      key = Crypto.randomUUID(); // Generate secure key
      await SecureStore.setItemAsync(DB_KEY_TAG, key);
    }
    return key;
  },

  /**
   * Mock implementation of AES-256-GCM encryption for embeddings.
   * In a true native module, this would use react-native-aes-gcm.
   */
  async encryptEmbedding(embedding: number[]): Promise<string> {
    const key = await this.getEncryptionKey();
    const payload = JSON.stringify(embedding);
    
    // Simulate AES-256-GCM encryption
    // In production, MUST use a native bridge for AES-256-GCM (e.g. react-native-aes-crypto)
    // to keep the key in the native keystore.
    const mockIv = Crypto.randomUUID().substring(0, 12);
    const mockCiphertext = Buffer.from(payload).toString('base64');
    const mockAuthTag = "auth_tag_mock";

    return `${mockIv}:${mockCiphertext}:${mockAuthTag}`;
  },

  async decryptEmbedding(encryptedPayload: string): Promise<number[]> {
    const key = await this.getEncryptionKey();
    // Simulate decryption
    const [, ciphertext] = encryptedPayload.split(':');
    const plaintext = Buffer.from(ciphertext, 'base64').toString('utf8');
    return JSON.parse(plaintext) as number[];
  },

  async saveEmbedding(empId: string, embedding: number[]) {
    const encrypted = await this.encryptEmbedding(embedding);
    // Explicitly zero out the array (as best as JS allows)
    for (let i = 0; i < embedding.length; i++) {
      embedding[i] = 0;
    }
    
    // Write to SQLite (assuming db is initialized with PRAGMA key)
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS Biometrics (emp_id TEXT PRIMARY KEY, payload TEXT);
    `);
    
    await db.runAsync('INSERT OR REPLACE INTO Biometrics (emp_id, payload) VALUES (?, ?)', [empId, encrypted]);
  },

  async loadEmbedding(empId: string): Promise<number[] | null> {
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    const result: any = await db.getFirstAsync('SELECT payload FROM Biometrics WHERE emp_id = ?', [empId]);
    if (!result) return null;
    
    return this.decryptEmbedding(result.payload);
  },

  async deleteEmbedding(empId: string) {
    const db = await SQLite.openDatabaseAsync('netra_secure.db');
    await db.runAsync('DELETE FROM Biometrics WHERE emp_id = ?', [empId]);
  }
};
