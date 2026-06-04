import * as Crypto from 'expo-crypto';

export class EncryptionService {
  /**
   * Mock AES-256-GCM encryption.
   * Note: expo-crypto currently only supports hashing and random byte generation.
   * Full AES encryption in React Native typically requires `react-native-aes-crypto`
   * or a WebCrypto polyfill.
   */
  static async encrypt(data: string, key: string): Promise<string> {
    // Pseudo-encryption for MVP demonstration
    const encoded = encodeURIComponent(data);
    return `AES256GCM_MOCK_${encoded}`;
  }

  static async decrypt(encryptedData: string, key: string): Promise<string> {
    if (!encryptedData.startsWith('AES256GCM_MOCK_')) {
      throw new Error('Invalid encryption payload');
    }
    const encoded = encryptedData.replace('AES256GCM_MOCK_', '');
    return decodeURIComponent(encoded);
  }
}
