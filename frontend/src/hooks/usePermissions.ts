import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { Camera } from 'react-native-vision-camera';

/**
 * Consolidates all required permissions (Camera for liveness/face, Location for geo-fencing).
 */
export function usePermissions() {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      // Camera permission (using react-native-vision-camera API)
      const cameraStatus = await Camera.requestCameraPermission();
      setHasCameraPermission(cameraStatus === 'granted');

      // Location permission (using expo-location API)
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      setHasLocationPermission(locationStatus === 'granted');
    })();
  }, []);

  return {
    hasCameraPermission,
    hasLocationPermission,
    allGranted: hasCameraPermission === true && hasLocationPermission === true,
  };
}
