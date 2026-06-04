import { useState, useEffect } from 'react';
import { GeoCaptureService } from '../features/location/GeoCaptureService';

/**
 * Hook to automatically request and capture the device's location
 * when a component mounts (used for geolocation proof).
 */
export function useLocation() {
  const [location, setLocation] = useState<{lat: number, lng: number, accuracy: number} | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    GeoCaptureService.getCurrentLocation()
      .then(loc => {
        if (mounted) setLocation(loc);
      })
      .catch(err => {
        if (mounted) setError(err.message);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { location, error };
}
