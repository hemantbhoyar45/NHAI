import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function TrustScoreScreen({ route, navigation }: any) {
  const { empId } = route.params || { empId: 'NHAI-TEST' };
  
  // Simulated components
  const score = 88; // Accept band
  const components = {
    face: 0.94,
    liveness: 0.88,
    device: 1.0,
    behavior: 1.0
  };

  const getBandLabel = (s: number) => {
    if (s >= 80) return { label: 'ACCEPTED', color: '#10b981' };
    if (s >= 60) return { label: 'RE-VERIFY', color: '#f59e0b' };
    return { label: 'REJECTED', color: '#ef4444' };
  };

  const band = getBandLabel(score);

  return (
    <View style={styles.container}>
      <Text style={styles.headline}>Identity Confidence Engine</Text>

      {/* Main radial score card */}
      <View style={styles.scoreCircle}>
        <Text style={styles.scoreNum}>{score}</Text>
        <Text style={[styles.scoreStatus, { color: band.color }]}>{band.label}</Text>
      </View>

      {/* Breakdown weights list */}
      <View style={styles.breakdownCard}>
        <Text style={styles.cardTitle}>Calibrated Signal Breakdown</Text>
        
        <View style={styles.scoreRow}>
          <Text style={styles.rowLabel}>Face Match Similarity (w: 0.45)</Text>
          <Text style={styles.rowVal}>{(components.face * 100).toFixed(0)}%</Text>
        </View>
        <View style={styles.divider} />
        
        <View style={styles.scoreRow}>
          <Text style={styles.rowLabel}>Adaptive Liveness (w: 0.35)</Text>
          <Text style={styles.rowVal}>{(components.liveness * 100).toFixed(0)}%</Text>
        </View>
        <View style={styles.divider} />

        <View style={styles.scoreRow}>
          <Text style={styles.rowLabel}>Trusted Device Binding (w: 0.20)</Text>
          <Text style={styles.rowVal}>{(components.device * 100).toFixed(0)}%</Text>
        </View>
        <View style={styles.divider} />

        <View style={styles.scoreRow}>
          <Text style={styles.rowLabel}>Behavior Consistency (w: 0.00)</Text>
          <Text style={styles.rowVal}>Pass</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.doneBtn} 
        onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] })}
      >
        <Text style={styles.btnText}>Complete Attendance Check-In</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, alignItems: 'center', justifyContent: 'space-between' },
  headline: { color: '#ffffff', fontSize: 18, fontWeight: 'bold', marginTop: 20 },
  scoreCircle: { width: 180, height: 180, borderRadius: 90, borderWidth: 8, borderColor: '#10b981', justifyContent: 'center', alignItems: 'center', marginVertical: 30 },
  scoreNum: { fontSize: 56, fontWeight: '900', color: '#ffffff' },
  scoreStatus: { fontSize: 14, fontWeight: '800', marginTop: 4, letterSpacing: 1 },
  breakdownCard: { width: '100%', backgroundColor: '#1e293b', padding: 18, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
  cardTitle: { color: '#94a3b8', fontSize: 13, fontWeight: '700', marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  rowLabel: { color: '#cbd5e1', fontSize: 12 },
  rowVal: { color: '#ffffff', fontWeight: 'bold', fontSize: 12 },
  divider: { height: 1, backgroundColor: '#334155', marginVertical: 4 },
  doneBtn: { backgroundColor: '#10b981', width: '100%', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' }
});
