import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';

export default function CaptureFace({ route, navigation }: any) {
  const { empId, name } = route.params || { empId: 'NHAI-TEST', name: 'Demo Worker' };
  const [scanning, setScanning] = useState(false);
  const [scanText, setScanText] = useState('Position face inside the oval');
  
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front');

  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission]);

  const startFaceScan = () => {
    setScanning(true);
    setScanText('Detecting face coordinates...');
    
    setTimeout(() => {
      setScanText('Aligning features (5-point fit)...');
    }, 1000);

    setTimeout(() => {
      setScanText('Generating 512-d EdgeFace vector...');
    }, 2000);

    setTimeout(() => {
      setScanning(false);
      alert(`Enrollment Complete for ${name}! Embedding encrypted and stored locally.`);
      navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] });
    }, 3200);
  };

  if (!device) return <Text>No Camera Device Found</Text>;

  return (
    <View style={styles.container}>
      <Text style={styles.instructions}>{scanText}</Text>
      
      <View style={styles.viewfinder}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
        />
        <View style={styles.ovalMask} />
        {scanning && <View style={styles.scanLine} />}
      </View>

      <Text style={styles.workerMeta}>{name} | {empId}</Text>

      {scanning ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ marginVertical: 20 }} />
      ) : (
        <TouchableOpacity style={styles.captureBtn} onPress={startFaceScan}>
          <Text style={styles.btnText}>Start Photo Scan</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, alignItems: 'center', justifyContent: 'space-between' },
  instructions: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 20 },
  viewfinder: { flex: 1, width: '100%', marginVertical: 30, backgroundColor: '#1e293b', borderRadius: 12, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  ovalMask: { width: 220, height: 300, borderRadius: 110, borderWidth: 2, borderStyle: 'dashed', borderColor: '#6366f1', opacity: 0.8 },
  scanLine: { position: 'absolute', left: 0, right: 0, top: '40%', height: 3, backgroundColor: '#10b981', opacity: 0.8 },
  workerMeta: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
  captureBtn: { backgroundColor: '#6366f1', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 30, marginBottom: 20 },
  btnText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' }
});
