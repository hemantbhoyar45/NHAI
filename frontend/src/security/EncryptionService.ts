import * as Crypto from 'expo-crypto';
// import Aes from 'react-native-aes-crypto'; // REQUIRES NATIVE BUILD

export class EncryptionService {
  /**
   * AES-256-GCM encryption.
   * 
   * NOTE FOR PRODUCTION DEPLOYMENT:
   * This file currently contains a mock implementation.
   * To achieve true DPDP compliance and prevent embedding theft, 
   * you MUST uncomment the `react-native-aes-crypto` implementation below 
   * and rebuild the native app (`npx expo run:android`).
   */
  static async encrypt(data: string, key: string): Promise<string> {
    /* TRUE NATIVE IMPLEMENTATION (Uncomment for Production)
    const iv = await Aes.randomKey(12);
    const cipher = await Aes.encrypt(data, key, iv, 'aes-256-gcm');
    return `${iv}:${cipher}`;
    */

    // Pseudo-encryption for MVP demonstration
    const encoded = encodeURIComponent(data);
    return `AES256GCM_MOCK_${encoded}`;
  }

  static async decrypt(encryptedData: string, key: string): Promise<string> {
    /* TRUE NATIVE IMPLEMENTATION (Uncomment for Production)
    const [iv, cipher] = encryptedData.split(':');
    return await Aes.decrypt(cipher, key, iv, 'aes-256-gcm');
    */

    if (!encryptedData.startsWith('AES256GCM_MOCK_')) {
      throw new Error('Invalid encryption payload');
    }
    const encoded = encryptedData.replace('AES256GCM_MOCK_', '');
    return decodeURIComponent(encoded);
  }
}
