import { AttendanceLedger, rowToAttendanceRecord } from '../ledger/AttendanceLedger';
import { syncApi } from '../../api/syncApi';
import { KeystoreService } from '../../security/KeystoreService';

export class SyncManager {
  static isSyncing = false;

  /**
   * Orchestrates the sync flow:
   * fetch pending -> sign batch -> API push -> mark verified locally
   */
  static async syncPending(): Promise<number> {
    if (this.isSyncing) return 0;
    this.isSyncing = true;
    try {
      const pendingRows = await AttendanceLedger.getPendingRecords();
      if (pendingRows.length === 0) return 0;

      const deviceId = await KeystoreService.getOrCreateDeviceKey();
      const records = pendingRows.map(rowToAttendanceRecord);

      // We sign the batch so the server can verify it came from a trusted device
      // For MVP without react-native-rsa, we use a mock signature
      const batchSignature = `MOCK_SIG_${deviceId}_${Date.now()}`;

      console.log(`[Sync] Pushing ${records.length} pending records...`);
      const response = await syncApi.pushBatch({
        device_id: deviceId,
        batch_signature: batchSignature,
        records,
      });

      let verifiedCount = 0;
      if (response.verified_ids && response.verified_ids.length > 0) {
        await AttendanceLedger.markVerified(response.verified_ids);
        verifiedCount = response.verified_ids.length;
      }
      
      // We don't delete immediately; G9 rule: keep verified local records until purged by TTL

      await AttendanceLedger.setLastSync(new Date().toISOString());
      console.log(`[Sync] Sync complete. Verified: ${verifiedCount}`);
      return verifiedCount;
    } catch (error) {
      console.error('[Sync] Failed to sync pending records', error);
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }
}
