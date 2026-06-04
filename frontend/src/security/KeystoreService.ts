import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

/**
 * Service to securely store keys in the device's Keychain (iOS) or Keystore (Android).
 */
export class KeystoreService {
  /**
   * Get or create a device key (e.g., for device binding and signing).
   */
  static async getOrCreateDeviceKey(): Promise<string> {
    let key = await SecureStore.getItemAsync('netra_device_key');
    if (!key) {
      key = 'dev-key-' + Date.now().toString(36) + Math.random().toString(36).substring(2);
      await SecureStore.setItemAsync('netra_device_key', key);
    }
    return key;
  }

  static async getOrCreateDbKey(): Promise<string> {
    let key = await SecureStore.getItemAsync('netra_db_key');
    if (!key) {
      key = 'db-key-' + Date.now().toString(36) + Math.random().toString(36).substring(2);
      await SecureStore.setItemAsync('netra_db_key', key);
    }
    return key;
  }

  /**
   * Stable device UUID — generated once on first launch, stored in SecureStore.
   * Used for device binding in attendance records (4e).
   */
  static async getDeviceId(): Promise<string> {
    let id = await SecureStore.getItemAsync('netra_device_id');
    if (!id) {
      id = Crypto.randomUUID();
      await SecureStore.setItemAsync('netra_device_id', id);
    }
    return id;
  }
}

