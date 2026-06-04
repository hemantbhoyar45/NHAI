import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { AttendanceLedger } from '../ledger/AttendanceLedger';
import { SyncManager } from './SyncManager';
import { isBackendReachable } from './connectivity';
import { useSyncStatusStore } from '../../store/syncStatusStore';
import { useNetworkStore } from '../../store/networkStore';

const POLL_INTERVAL_MS = 10000;

/**
 * App-level auto-sync orchestrator. Flushes the offline ledger automatically:
 *   - on app start
 *   - whenever the app returns to the foreground (AppState 'active')
 *   - on a periodic poll (catches reconnects while staying foregrounded)
 *
 * It only runs when there are pending records AND the backend is reachable, and
 * is guarded against overlapping runs. Verified records are purged by
 * SyncManager after the backend confirms them (G9-safe).
 *
 * Production upgrade: swap the poll for @react-native-community/netinfo events
 * (instant on-reconnect) and register an OS background task
 * (expo-background-fetch + expo-task-manager) so sync also runs while the app is
 * backgrounded or closed.
 */
export function useAutoSync() {
  const inFlight = useRef(false);

  useEffect(() => {
    const attempt = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      const sync = useSyncStatusStore.getState();
      const net = useNetworkStore.getState();
      try {
        // Always refresh connectivity so the OFFLINE/ONLINE badge stays current.
        const reachable = await isBackendReachable();
        net.setOnline(reachable);
        if (!reachable) return;

        const stats = await AttendanceLedger.getSyncStats();
        if (stats.pending > 0) {
          sync.setSyncing();
          const n = await SyncManager.executeSync();
          if (n > 0) {
            console.log(`[AutoSync] Flushed ${n} record(s) to cloud.`);
            sync.setDone(n);
          } else {
            sync.reset();
          }
        }
      } catch {
        // Offline or backend down — records stay pending; retried next cycle.
        sync.reset();
      } finally {
        inFlight.current = false;
      }
    };

    // 1. On app start.
    attempt();

    // 2. On return to foreground.
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active') attempt();
    });

    // 3. Periodic poll (covers reconnects while the app stays open).
    const timer = setInterval(attempt, POLL_INTERVAL_MS);

    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
}
