import axios from 'axios';

// Same host resolution as the rest of the app (LAN IP / emulator alias).
const API_ROOT = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000';

/**
 * Lightweight reachability probe — no native dependency. Hits the backend's
 * health endpoint with a short timeout. We check the *backend* (not generic
 * internet) because that's what actually matters for sync.
 *
 * Production upgrade: replace polling with @react-native-community/netinfo for
 * instant connectivity-change events.
 */
export async function isBackendReachable(timeoutMs = 4000): Promise<boolean> {
  try {
    await axios.get(`${API_ROOT}/api/v1/health`, { timeout: timeoutMs });
    return true;
  } catch {
    return false;
  }
}
