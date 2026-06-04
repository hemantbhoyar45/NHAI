import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import * as Haptics from 'expo-haptics';
import { AttendanceLedger } from '../../features/ledger/AttendanceLedger';
import { KeystoreService } from '../../security/KeystoreService';
import { useLocation } from '../../hooks/useLocation';
import { useLivenessChallenge, ChallengePhase } from '../../features/auth-pipeline/useLivenessChallenge';
import { useToastStore } from '../../store/toastStore';

const PHASE_COPY: Record<ChallengePhase, string> = {
  detecting: 'Position your face in the frame',
  ready: 'Slowly turn your head to one side…',
  turned: 'Now turn back to face forward',
  done: 'Liveness Verified!',
};

export default function ActiveChallengeScreen({ route, navigation }: any) {
  const { empId, trustResult } = route.params || {};
  const [phase, setPhase] = useState<ChallengePhase>('detecting');
  const [verified, setVerified] = useState(false);
  const [processing, setProcessing] = useState(false);
  const device = useCameraDevice('front');
  const { location: gpsLocation } = useLocation();

  // Real active-liveness challenge: head-turn (forward → turn → return to center),
  // computed from BlazeFace keypoints. See useLivenessChallenge.
  const { frameProcessor } = useLivenessChallenge((p) => {
    setPhase(p);
    if (p === 'done') {
      setVerified(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  });

  const commitAttendance = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const geo = gpsLocation ?? { lat: 28.7041, lng: 77.1025, accuracy: 999 };
      const deviceId = await KeystoreService.getDeviceId();

      // Upgrade the trust score now that active liveness passed.
      const upgradedTrust = {
        ...trustResult,
        category: 'HIGH_TRUST',
        score: Math.max(trustResult.score, 80), // Ensure it crosses threshold
        reasons: [...trustResult.reasons, 'Active Liveness (Head-Turn) Verified'],
      };

      // Passive PAD + active head-turn ⇒ passive+active liveness; pass the real
      // pipeline component scores rather than the defaults.
      await AttendanceLedger.writeSecureRecord(
        empId, deviceId, upgradedTrust, geo,
        upgradedTrust.components.liveness, 'passive+active', upgradedTrust.components.face);

      useToastStore.getState().show(`✅ Verified (active liveness) — attendance marked for ${empId}`, 'success');
      setTimeout(() => {
        navigation.navigate('Main', { screen: 'History' });
      }, 1000);
    } catch (e) {
      console.error('Ledger Commit Failed', e);
      setProcessing(false);
    }
  };

  useEffect(() => {
    if (verified) {
      commitAttendance();
    }
  }, [verified]);

  if (!device) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={!verified}
        frameProcessor={frameProcessor}
      />

      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.instructionBox}>
          <Text style={styles.warningText}>Borderline Trust — Active Liveness</Text>
          <Text style={styles.instructionText}>{PHASE_COPY[phase]}</Text>
        </View>

        {/* Dev-only manual override. Hidden in release/demo builds so the real
            head-turn challenge is what gets demonstrated. */}
        {__DEV__ && !verified && (
          <TouchableOpacity
            style={styles.demoButton}
            onPress={() => {
              setVerified(true);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
          >
            <Text style={styles.demoButtonText}>[Dev: Skip Challenge]</Text>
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
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    color: '#1e293b',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  demoButton: {
    position: 'absolute',
    bottom: 50,
    backgroundColor: '#2563eb',
    padding: 15,
    borderRadius: 8,
  },
  demoButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
