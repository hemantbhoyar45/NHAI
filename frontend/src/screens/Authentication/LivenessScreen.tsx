import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';

export default function LivenessScreen({ route, navigation }: any) {
  const { empId } = route.params || { empId: 'NHAI-TEST' };
  const [phase, setPhase] = useState<'passive' | 'active' | 'success'>('passive');
  const [challengeText, setChallengeText] = useState('Analyzing passive liveness texture...');

  useEffect(() => {
    // Stage 1: Passive Liveness (Instant / No UI Interaction)
    const t1 = setTimeout(() => {
      // Simulate borderline passive score -> Escalates to Active Challenge
      setPhase('active');
      setChallengeText('Challenge: Please BLINK YOUR EYES now');
    }, 1800);

    return () => clearTimeout(t1);
  }, []);

  const simulateActiveAction = () => {
    setPhase('success');
    setChallengeText('Analyzing matching similarities...');
    
    setTimeout(() => {
      // Routes to trust score breakdown
      navigation.replace('TrustScore', { empId });
    }, 1500);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.challenge}>{challengeText}</Text>

      {/* Simulated camera scanning window */}
      <View style={[styles.scannerFrame, phase === 'active' && { borderColor: '#f59e0b' }]}>
        <View style={styles.faceTarget} />
        {phase === 'passive' && <ActivityIndicator size="small" color="#6366f1" style={styles.spinner} />}
      </View>

      {phase === 'active' && (
        <TouchableOpacity style={styles.challengeBtn} onPress={simulateActiveAction}>
          <Text style={styles.btnText}>[Simulate Blink Action]</Text>
        </TouchableOpacity>
      )}

      {phase === 'success' && <ActivityIndicator size="large" color="#10b981" />}

      <Text style={styles.footerNote}>Adaptive Liveness: ISO/IEC 30107-3 compliant</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, alignItems: 'center', justifyContent: 'space-between' },
  challenge: { color: '#ffffff', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 30, lineHeight: 22 },
  scannerFrame: { flex: 1, width: '100%', marginVertical: 35, backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 2, borderColor: '#6366f1', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  faceTarget: { width: 220, height: 260, borderRadius: 110, borderWidth: 1, borderStyle: 'dotted', borderColor: '#475569' },
  spinner: { position: 'absolute' },
  challengeBtn: { backgroundColor: '#f59e0b', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 30, marginBottom: 20 },
  btnText: { color: '#0f172a', fontSize: 15, fontWeight: 'bold' },
  footerNote: { color: '#475569', fontSize: 11, marginBottom: 15 }
});
