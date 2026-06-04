import { EncryptionService } from './EncryptionService';
import { KeystoreService } from './KeystoreService';

export class EmbeddingProtection {
  /**
   * Encrypts a Float32Array embedding before storage.
   */
  static async encryptEmbedding(embedding: Float32Array | number[]): Promise<string> {
    const dbKey = await KeystoreService.getOrCreateDbKey();
    const dataString = JSON.stringify(Array.from(embedding));
    return await EncryptionService.encrypt(dataString, dbKey);
  }

  /**
   * Decrypts an encrypted embedding string back into a Float32Array.
   */
  static async decryptEmbedding(encryptedPayload: string): Promise<Float32Array> {
    const dbKey = await KeystoreService.getOrCreateDbKey();
    const dataString = await EncryptionService.decrypt(encryptedPayload, dbKey);
    const parsed = JSON.parse(dataString) as number[];
    return new Float32Array(parsed);
  }
}
