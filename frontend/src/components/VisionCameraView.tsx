import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { useFacePipeline } from '../features/auth-pipeline/useFacePipeline';
import MLOverlay from './MLOverlay';

export default function VisionCameraView() {
  const device = useCameraDevice('front');
  const { frameProcessor, faceBox, isAligned, spoofProbability } = useFacePipeline();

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
  }
});
