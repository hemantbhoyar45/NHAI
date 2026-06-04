import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { FacePipelineOptions, useFacePipeline } from '../features/auth-pipeline/useFacePipeline';
import MLOverlay from './MLOverlay';

export default function VisionCameraView(props: FacePipelineOptions) {
  const device = useCameraDevice('front');
  const { hasPermission, requestPermission } = useCameraPermission();
  const [denied, setDenied] = useState(false);
  const { frameProcessor, faceBox, isAligned, spoofProbability } = useFacePipeline(props);

  // Request camera permission before the <Camera> is ever mounted.
  // Mounting <Camera isActive> without permission throws `camera-permission-denied`.
  useEffect(() => {
    if (!hasPermission) {
      requestPermission().then(granted => setDenied(!granted));
    }
  }, [hasPermission, requestPermission]);

  if (!hasPermission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera access is required for face authentication.</Text>
        <TouchableOpacity
          style={styles.permissionBtn}
          onPress={() => (denied ? Linking.openSettings() : requestPermission().then(g => setDenied(!g)))}
        >
          <Text style={styles.permissionBtnText}>{denied ? 'Open Settings' : 'Grant Camera Access'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return <View style={styles.container} />; // Or generic fallback
  }

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        frameProcessor={frameProcessor}
        pixelFormat="rgb" // required for TFLite models
      />
      <MLOverlay
        faceBox={faceBox}
        isAligned={isAligned}
        spoofProbability={spoofProbability}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  permissionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionBtn: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 30,
  },
  permissionBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
