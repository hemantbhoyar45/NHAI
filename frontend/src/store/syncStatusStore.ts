import { create } from 'zustand';

export type SyncBannerPhase = 'idle' | 'syncing' | 'done';

interface SyncStatusStore {
  phase: SyncBannerPhase;
  count: number;
  setSyncing: () => void;
  setDone: (count: number) => void;
  reset: () => void;
}

/**
 * App-wide sync status, driven by the auto-sync orchestrator and rendered by
 * <SyncBanner/>. Lets the UI surface the offline→online flush moment.
 */
export const useSyncStatusStore = create<SyncStatusStore>((set) => ({
  phase: 'idle',
  count: 0,
  setSyncing: () => set({ phase: 'syncing' }),
  setDone: (count) => set({ phase: 'done', count }),
  reset: () => set({ phase: 'idle', count: 0 }),
}));
