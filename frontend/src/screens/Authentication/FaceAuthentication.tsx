import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import VisionCameraView from '../../components/VisionCameraView';
import PipelineHUD from '../../components/PipelineHUD';
import ErrorBoundary from '../../components/ErrorBoundary';
import { modelManager } from '../../services/ml/ModelManager';
import { useAuthPipelineStore } from '../../store/authPipelineStore';
import { AttendanceLedger } from '../../features/ledger/AttendanceLedger';
import { BiometricVault, EnrolledWorker } from '../../features/storage/BiometricVault';
import { useLocation } from '../../hooks/useLocation';
import { KeystoreService } from '../../security/KeystoreService';
import { useToastStore } from '../../store/toastStore';

export default function FaceAuthentication({ navigation }: any) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [worker, setWorker] = useState<EnrolledWorker | null>(null);

  // Listen to Trust Results
  const trustResult = useAuthPipelineStore(state => state.trustResult);
  const committedRef = useRef(false);

  // Real GPS capture — starts immediately on mount
  const { location: gpsLocation } = useLocation();

  useEffect(() => {
    let mounted = true;
    useAuthPipelineStore.getState().reset();

    const init = async () => {
      try {
        // Load models and the enrolled template in parallel.
        const [, enrolled] = await Promise.all([
          modelManager.initialize(),
          BiometricVault.getMostRecent(),
        ]);
        if (!mounted) return;
        setWorker(enrolled);
        setIsInitializing(false);
      } catch (err) {
        if (mounted) {
          setInitError('Failed to load ML models. Ensure models are bundled.');
          setIsInitializing(false);
        }
      }
    };

    init();
    return () => { mounted = false; };
  }, []);

  // Ledger Writing Effect — commit attendance for the verified worker.
  useEffect(() => {
    if (!trustResult || !worker || committedRef.current) return;

    if (trustResult.category === 'HIGH_TRUST') {
      committedRef.current = true;
      const commitAttendance = async () => {
        try {
          // Use real GPS if available, fall back to site default (G4 — offline GPS)
          const geo = gpsLocation ?? { lat: 28.7041, lng: 77.1025, accuracy: 999 };
          const deviceId = await KeystoreService.getDeviceId();
          // Pass the real pipeline component scores so the ledger records the
          // actual face-match and liveness, not the defaults.
          await AttendanceLedger.writeSecureRecord(
            worker.empId, deviceId, trustResult, geo,
            trustResult.components.liveness, 'passive', trustResult.components.face);
          useToastStore.getState().show(`✅ Verified — attendance marked for ${worker.empId}`, 'success');
          setTimeout(() => {
            navigation.navigate('Main', { screen: 'History' });
            useAuthPipelineStore.getState().reset();
          }, 1500);
        } catch (e) {
          console.error('Ledger Commit Failed', e);
        }
      };
      commitAttendance();
    } else if (trustResult.category === 'ESCALATE') {
      committedRef.current = true;
      useToastStore.getState().show('Additional liveness check required…', 'info');
      // Navigate to the Active Liveness Challenge (Blink Detection)
      setTimeout(() => {
        navigation.replace('ActiveChallenge', {
          empId: worker.empId,
          trustResult: trustResult,
          worker: worker
        });
        useAuthPipelineStore.getState().reset();
      }, 1000); // Small delay to let user read the HUD
    } else if (trustResult.category === 'REJECT') {
      // Not committed (no committedRef) so the user can reposition and retry.
      // The toast store de-spams by keeping the same message visible.
      useToastStore.getState().show('❌ Identity Not Recognized', 'error');
    }
  }, [trustResult, navigation, worker, gpsLocation]);


  if (isInitializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Initializing Neural Engine...</Text>
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: '#ef4444' }}>{initError}</Text>
      </View>
    );
  }

  // No enrolled template — verification is impossible until someone enrolls.
  if (!worker) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.emptyTitle}>No Enrolled Worker</Text>
        <Text style={styles.emptyText}>
          Enroll a worker's face before marking attendance. Verification runs a 1:1
          match against the stored biometric template.
        </Text>
        <TouchableOpacity
          style={styles.enrollBtn}
          onPress={() => navigation.navigate('Consent')}
        >
          <Text style={styles.enrollBtnText}>Enroll New Employee</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        <VisionCameraView mode="verify" referenceEmbedding={worker.embedding} />
        <PipelineHUD />
        <View style={styles.subjectTag} pointerEvents="none">
          <Text style={styles.subjectText}>Verifying: {worker.name || worker.empId}</Text>
        </View>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingText: {
    color: '#64748b',
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyTitle: { color: '#1e293b', fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  emptyText: { color: '#64748b', fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  enrollBtn: { backgroundColor: '#2563eb', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 30 },
  enrollBtnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  subjectTag: {
    position: 'absolute', bottom: 40, alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#dbeafe',
  },
  subjectText: { color: '#1e293b', fontSize: 13, fontWeight: '600' },
});
