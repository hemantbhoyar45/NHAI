import { SyncManager } from './SyncManager';

/**
 * Background Sync execution wrapper.
 * In a production React Native environment, this would integrate with
 * expo-background-fetch and expo-task-manager to periodically wake up
 * and execute SyncManager.executeSync().
 * 
 * For Phase 1 MVP, we provide the manual hook that can be called on app start,
 * network reconnect, or via a button in the SyncStatusScreen.
 */
export const BackgroundSync = {
  /**
   * Registers the background fetch task with the OS.
   */
  async registerTaskAsync() {
    console.log("[BackgroundSync] Registering sync task with OS (Mocked for MVP)...");
    // e.g. await BackgroundFetch.registerTaskAsync(SYNC_TASK_NAME, { ... });
  },

  /**
   * Unregisters the background task.
   */
  async unregisterTaskAsync() {
    console.log("[BackgroundSync] Unregistering sync task...");
  },

  /**
   * Immediately executes a foreground sync.
   * Resolves to true if any records were synced, false otherwise.
   */
  async triggerImmediateSync(): Promise<boolean> {
    console.log("[BackgroundSync] Triggering immediate sync...");
    try {
      const count = await SyncManager.executeSync();
      return count > 0;
    } catch (e) {
      console.error("[BackgroundSync] Immediate sync failed", e);
      return false;
    }
  }
};
