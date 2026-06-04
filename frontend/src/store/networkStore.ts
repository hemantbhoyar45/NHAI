import { create } from 'zustand';

interface NetworkStore {
  online: boolean | null; // null = not yet checked
  setOnline: (online: boolean) => void;
}

/**
 * App-wide connectivity state, updated by the auto-sync poll (useAutoSync) and
 * rendered by <NetworkBadge/>. Lets every screen — including the offline
 * verification camera — show whether the device currently has backend access.
 */
export const useNetworkStore = create<NetworkStore>((set) => ({
  online: null,
  setOnline: (online) => set({ online }),
}));
