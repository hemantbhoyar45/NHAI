import { SyncRepository } from './SyncRepository';
import { SyncBatch } from '../../../../shared/types';
import axios from 'axios';
import * as Crypto from 'expo-crypto';

// Host root comes from EXPO_PUBLIC_API_URL (LAN IP on a physical device).
// Falls back to the Android emulator localhost mapping.
const API_ROOT = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000';
const BACKEND_URL = `${API_ROOT}/api/v1`;

export const SyncManager = {
  async executeSync(): Promise<number> {
    try {
      console.log('[SyncManager] Starting sync process...');
      
      const pendingRecords = await SyncRepository.getPendingRecords();
      
      if (pendingRecords.length === 0) {
        console.log('[SyncManager] No pending records to sync.');
        return 0;
      }
      
      console.log(`[SyncManager] Found ${pendingRecords.length} pending records.`);

      // Create signature for the batch (simulated device key signing)
      // In production, this would use a secure private key from Keystore
      const payloadString = JSON.stringify(pendingRecords);
      const signature = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        payloadString + "device_private_key_secret"
      );

      const syncBatch: SyncBatch = {
        device_id: 'pending_device_binding', // Should fetch actual device ID
        signature,
        records: pendingRecords
      };

      // POST to backend
      const response = await axios.post(`${BACKEND_URL}/sync`, syncBatch);
      
      const { verified_ids, failed_ids } = response.data;
      
      console.log(`[SyncManager] Backend confirmed ${verified_ids.length} verified records.`);
      
      if (verified_ids && verified_ids.length > 0) {
        // Safe durable purge: mark as verified first, then purge
        await SyncRepository.markAsVerified(verified_ids);
        await SyncRepository.purgeVerifiedRecords();
        console.log('[SyncManager] Safely purged verified records from local ledger.');
      }
      
      if (failed_ids && failed_ids.length > 0) {
        console.warn(`[SyncManager] Backend rejected ${failed_ids.length} records.`, failed_ids);
        // Handle failed records (e.g., flag for admin review, quarantine)
      }

      return verified_ids.length;

    } catch (error) {
      console.error('[SyncManager] Sync failed:', error);
      throw error;
    }
  }
};
