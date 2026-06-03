import { create } from 'zustand';
import { AuthState, TrustScoreResult } from '../types/auth-pipeline';

interface AuthPipelineStore {
  currentState: AuthState;
  trustResult: TrustScoreResult | null;
  error: string | null;
  setState: (state: AuthState) => void;
  setTrustResult: (result: TrustScoreResult) => void;
  setError: (error: string) => void;
  reset: () => void;
  getCurrentState: () => AuthState;
}

export const useAuthPipelineStore = create<AuthPipelineStore>((set, get) => ({
  currentState: AuthState.IDLE,
  trustResult: null,
  error: null,
  setState: (state: AuthState) => set({ currentState: state }),
  setTrustResult: (result: TrustScoreResult) => set({ trustResult: result }),
  setError: (error: string) => set({ error }),
  reset: () => set({ 
    currentState: AuthState.DETECTING, 
    trustResult: null, 
    error: null 
  }),
  getCurrentState: () => get().currentState,
}));
