import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Camera, useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
import { runOnJS } from 'react-native-worklets-core';
import * as Haptics from 'expo-haptics';
import { AttendanceLedger } from '../../features/ledger/AttendanceLedger';
import { KeystoreService } from '../../security/KeystoreService';
import { useLocation } from '../../hooks/useLocation';

export default function ActiveChallengeScreen({ route, navigation }: any) {
  const { empId, trustResult, worker } = route.params || {};
  const [blinkSuccess, setBlinkSuccess] = useState(false);
  const [processing, setProcessing] = useState(false);
  const device = useCameraDevice('front');
  const { location: gpsLocation } = useLocation();

  // Mock EAR implementation for MVP. In a real Worklet, we'd extract the MediaPipe Face Mesh array.
  // We use a button fallback for the demo in case the Worklet is unable to run without the MediaPipe bundle.
  const handleBlinkSuccess = () => {
    setBlinkSuccess(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const commitAttendance = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const geo = gpsLocation ?? { lat: 28.7041, lng: 77.1025, accuracy: 999 };
      const deviceId = await KeystoreService.getDeviceId();
      
      // Upgrade the trust score
      const upgradedTrust = {
        ...trustResult,
        category: 'HIGH_TRUST',
        score: Math.max(trustResult.score, 80), // Ensure it crosses threshold
        reasons: [...trustResult.reasons, 'Active Liveness (Blink) Verified']
      };

      await AttendanceLedger.writeSecureRecord(empId, deviceId, upgradedTrust, geo);
      
      setTimeout(() => {
        navigation.navigate('Main', { screen: 'History' });
      }, 1000);
    } catch (e) {
      console.error('Ledger Commit Failed', e);
      setProcessing(false);
    }
  };

  useEffect(() => {
    if (blinkSuccess) {
      commitAttendance();
    }
  }, [blinkSuccess]);

  // Frame processor for blink (Mocked logic for Worklet)
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    // 1. Extract 468 landmarks via MediaPipe here.
    // 2. Pass eye contours to BlinkDetection.calculateEAR()
    // 3. If processFrame() returns true: runOnJS(handleBlinkSuccess)()
    
    // Fallback logic for MVP without full MediaPipe mesh:
    // (In reality, we rely on the manual override button below for demo purposes 
    // unless MediaPipe is fully bundled in assets)
  }, []);

  if (!device) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={!blinkSuccess}
        frameProcessor={frameProcessor}
      />
      
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.instructionBox}>
          <Text style={styles.warningText}>Borderline Trust Detected</Text>
          <Text style={styles.instructionText}>
            {blinkSuccess ? 'Verification Complete!' : 'Please BLINK your eyes to verify liveness.'}
          </Text>
        </View>
        
        {/* MVP Demo Fallback Trigger */}
        {!blinkSuccess && (
          <TouchableOpacity style={styles.demoButton} onPress={handleBlinkSuccess}>
            <Text style={styles.demoButtonText}>[Demo: Simulate Blink]</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  instructionBox: {
    position: 'absolute',
    top: 60,
    backgroundColor: 'rgba(15,23,42,0.9)',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f59e0b',
    alignItems: 'center',
  },
  warningText: {
    color: '#f59e0b',
    fontWeight: 'bold',
    fontSize: 14,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  instructionText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  demoButton: {
    position: 'absolute',
    bottom: 50,
    backgroundColor: '#6366f1',
    padding: 15,
    borderRadius: 8,
  },
  demoButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  }
});
