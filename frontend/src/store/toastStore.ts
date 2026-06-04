import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

interface ToastStore {
  id: number;            // bumped on every show() so the UI re-triggers its timer
  message: string | null;
  type: ToastType;
  show: (message: string, type?: ToastType) => void;
  hide: () => void;
}

/**
 * App-wide transient toast. Call useToastStore.getState().show(msg, type) from
 * anywhere (screens, effects, worklet JS callbacks). Rendered by <Toast/>.
 */
export const useToastStore = create<ToastStore>((set, get) => ({
  id: 0,
  message: null,
  type: 'info',
  show: (message, type = 'info') => set({ id: get().id + 1, message, type }),
  hide: () => set({ message: null }),
}));
