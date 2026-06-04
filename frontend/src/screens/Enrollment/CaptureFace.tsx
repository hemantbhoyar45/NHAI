import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import VisionCameraView from '../../components/VisionCameraView';
import ErrorBoundary from '../../components/ErrorBoundary';
import { modelManager } from '../../services/ml/ModelManager';
import { BiometricVault } from '../../features/storage/BiometricVault';
import { useAuthPipelineStore } from '../../store/authPipelineStore';
import { employeeApi } from '../../api/employeeApi';
import { KeystoreService } from '../../security/KeystoreService';

const REQUIRED_SAMPLES = 5;

/** Element-wise mean of N equal-length embeddings. */
function averageEmbeddings(samples: number[][]): number[] {
  const dims = samples[0].length;
  const out = new Array(dims).fill(0);
  for (const s of samples) {
    for (let i = 0; i < dims; i++) out[i] += s[i];
  }
  for (let i = 0; i < dims; i++) out[i] /= samples.length;
  return out;
}

export default function CaptureFace({ route, navigation }: any) {
  const { empId, name } = route.params || { empId: 'NHAI-TEST', name: 'Demo Worker' };

  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const samplesRef = useRef<number[][]>([]);
  const finalizedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    useAuthPipelineStore.getState().reset();
    (async () => {
      try {
        await modelManager.initialize();
        if (mounted) setIsInitializing(false);
      } catch {
        if (mounted) {
          setInitError('Failed to load ML models. Ensure models are bundled.');
          setIsInitializing(false);
        }
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleSample = (embedding: number[]) => {
    if (finalizedRef.current) return;
    samplesRef.current.push(embedding);
    const n = samplesRef.current.length;
    setCount(n);

    if (n >= REQUIRED_SAMPLES) {
      finalizedRef.current = true;
      finalizeEnrollment();
    }
  };

  const finalizeEnrollment = async () => {
    setSaving(true);
    try {
      const template = averageEmbeddings(samplesRef.current);
      await BiometricVault.saveEmbedding(empId, template, name);
      
      try {
        const deviceId = await KeystoreService.getOrCreateDeviceKey();
        await employeeApi.enroll({
          employee_id: empId,
          name: name,
          device_id: deviceId,
          device_public_key: 'MOCK_PUBLIC_KEY',
        });
        console.log('[Enrollment] Synced to backend');
      } catch (apiError) {
        console.warn('[Enrollment] Backend sync failed, will retry later.', apiError);
        // Fallback: offline enrollment is accepted, sync handled later
      }

      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });
    } catch (e) {
      setInitError('Failed to save biometric template.');
      setSaving(false);
    }
  };

  if (isInitializing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Initializing Neural Engine...</Text>
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.center}>
        <Text style={{ color: '#ef4444', textAlign: 'center', paddingHorizontal: 30 }}>{initError}</Text>
      </View>
    );
  }

  const progressText = saving
    ? 'Encrypting & storing template...'
    : `Hold still — capturing samples ${count}/${REQUIRED_SAMPLES}`;

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        <VisionCameraView mode="enroll" enrollSamples={REQUIRED_SAMPLES} onEnrollSample={handleSample} />

        {/* Enrollment progress banner */}
        <View style={styles.banner} pointerEvents="none">
          <Text style={styles.bannerText}>{progressText}</Text>
          <Text style={styles.metaText}>{name} | {empId}</Text>
          <View style={styles.dots}>
            {Array.from({ length: REQUIRED_SAMPLES }).map((_, i) => (
              <View key={i} style={[styles.dot, i < count && styles.dotFilled]} />
            ))}
          </View>
          {saving && <ActivityIndicator size="small" color="#10b981" style={{ marginTop: 12 }} />}
        </View>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#94a3b8', marginTop: 15, fontSize: 16, fontWeight: '600' },
  banner: {
    position: 'absolute', top: 50, left: 20, right: 20,
    backgroundColor: 'rgba(15,23,42,0.85)', padding: 16, borderRadius: 10, alignItems: 'center',
  },
  bannerText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  metaText: { color: '#94a3b8', fontSize: 12, fontWeight: '600', marginTop: 6 },
  dots: { flexDirection: 'row', marginTop: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#334155', marginHorizontal: 5 },
  dotFilled: { backgroundColor: '#10b981' },
});
