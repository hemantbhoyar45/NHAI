import { useCameraDevice } from 'react-native-vision-camera';

/**
 * Thin wrapper around VisionCamera's device selection to ensure we always default
 * to the front-facing camera for biometric capture.
 */
export function useCamera() {
  const device = useCameraDevice('front');
  return { device };
}
