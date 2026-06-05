import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, useCameraDevice, useCameraFormat, useCameraPermission } from 'react-native-vision-camera';
import { FacePipelineOptions, useFacePipeline } from '../features/auth-pipeline/useFacePipeline';
import MLOverlay from './MLOverlay';

export default function VisionCameraView(props: FacePipelineOptions) {
  const device = useCameraDevice('front');
  const { hasPermission, requestPermission } = useCameraPermission();
  const [denied, setDenied] = useState(false);
  const { frameProcessor, faceBox, isAligned, spoofProbability } = useFacePipeline(props);

  // Without a format, VisionCamera picks the camera's HIGHEST resolution (often
  // 1080p/4K). Each frame is then a multi-MB buffer that the resize plugin
  // copies per call — at the default 192 MB heap they pile up faster than GC can
  // reclaim and the native resize allocation OOMs. Cap at 720p (the models only
  // need 112×112, so a face filling the frame has ample detail) and prefer a
  // lower max FPS so fewer frame buffers are in flight.
  const format = useCameraFormat(device, [
    { videoResolution: { width: 1280, height: 720 } },
    { fps: 30 },
  ]);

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
        format={format}
        fps={15}
        frameProcessor={frameProcessor}
        // `yuv` is the native analyzer format and the cheapest per frame. The
        // resize plugin reads it and outputs BGR float32 for the TFLite models
        // (see the `pixelFormat: 'bgr'` resize calls in useFacePipeline), so the
        // camera does NOT need to deliver rgb — that only inflated memory.
        pixelFormat="yuv"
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
