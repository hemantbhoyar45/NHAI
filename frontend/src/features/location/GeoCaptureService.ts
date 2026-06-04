import * as Location from 'expo-location';

export class GeoCaptureService {
  /**
   * Requests foreground location permission and captures the current GPS coordinates.
   * G4: Offline GPS is used for geolocation proofs.
   */
  static async getCurrentLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access location was denied');
    }

    const location = await Location.getCurrentPositionAsync({
      // We can use balanced or highest accuracy depending on battery tradeoffs
      accuracy: Location.Accuracy.Balanced,
    });
    
    return {
      lat: location.coords.latitude,
      lng: location.coords.longitude,
      accuracy: location.coords.accuracy ?? 0,
    };
  }
}
