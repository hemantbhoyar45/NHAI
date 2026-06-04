import { useEffect } from 'react';
import { useNetwork } from '../../hooks/useNetwork';
import { SyncManager } from './SyncManager';

/**
 * Hook to automatically trigger background synchronization
 * whenever network connectivity is restored.
 */
export function useBackgroundSync() {
  const isOnline = useNetwork();

  useEffect(() => {
    if (isOnline) {
      console.log('[BackgroundSync] Connectivity detected. Initiating sync...');
      SyncManager.syncPending();
    }
  }, [isOnline]);
}
