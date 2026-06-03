import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { demoSession } from '../store/demoSession';

export default function DashboardScreen({ navigation }: any) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logoText}>NETRA AI</Text>
        <Text style={styles.supervisorName}>Active: {demoSession.currentUser.username}</Text>
      </View>

      {/* Stats Summary Widget */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>Worksite Status (Delhi Zone 4)</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>12</Text>
            <Text style={styles.statLabel}>Check-ins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: '#f59e0b' }]}>3</Text>
            <Text style={styles.statLabel}>Pending Sync</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: '#10b981' }]}>98%</Text>
            <Text style={styles.statLabel}>Avg Trust</Text>
          </View>
        </View>
        <View style={styles.badgeContainer}>
          <View style={styles.statusIndicator} />
          <Text style={styles.badgeText}>Offline Mode — Satellite GPS Active</Text>
        </View>
      </View>

      {/* Main Actions */}
      <Text style={styles.sectionTitle}>Biometric Actions</Text>
      
      <TouchableOpacity 
        style={styles.actionCard} 
        onPress={() => navigation.navigate('Consent')}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.dotAccent, { backgroundColor: '#6366f1' }]} />
          <Text style={styles.cardTitle}>New Employee Enrollment</Text>
        </View>
        <Text style={styles.cardDesc}>Collect biometrics under DPDP rules and create 1:1 on-device profile templates.</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.actionCard} 
        onPress={() => navigation.navigate('FaceAuth')}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.dotAccent, { backgroundColor: '#10b981' }]} />
          <Text style={styles.cardTitle}>Verify Face Attendance</Text>
        </View>
        <Text style={styles.cardDesc}>Scan worker face offline. Runs EdgeFace recognition and adaptive liveness check.</Text>
      </TouchableOpacity>

      {/* Logs/Ledger Actions */}
      <Text style={styles.sectionTitle}>Ledger & Audits</Text>
      
      <TouchableOpacity 
        style={styles.ledgerCard} 
        onPress={() => navigation.navigate('AttendanceHistory')}
      >
        <Text style={styles.ledgerTitle}>View Offline Ledger History</Text>
        <Text style={styles.ledgerDesc}>Check the local tamper-evident hash-chained database entries.</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25, marginTop: 20 },
  logoText: { fontSize: 24, fontWeight: '900', color: '#ffffff', letterSpacing: 1 },
  supervisorName: { fontSize: 13, color: '#94a3b8' },
  statsCard: { backgroundColor: '#1e293b', borderRadius: 12, padding: 18, borderVertical: 1, borderColor: '#334155', marginBottom: 30 },
  statsTitle: { fontSize: 14, fontWeight: '600', color: '#94a3b8', marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  statBox: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 28, fontWeight: 'bold', color: '#ffffff' },
  statLabel: { fontSize: 11, color: '#64748b', marginTop: 4 },
  badgeContainer: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#334155', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusIndicator: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981', marginRight: 6 },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#cbd5e1' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#ffffff', marginTop: 10, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  actionCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 10, borderLeftWidth: 4, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  dotAccent: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
  cardDesc: { fontSize: 13, color: '#64748b', lineHeight: 18 },
  ledgerCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 10, borderStyle: 'dashed', borderWidth: 1, borderColor: '#475569', marginBottom: 20 },
  ledgerTitle: { fontSize: 15, fontWeight: 'bold', color: '#cbd5e1', marginBottom: 4 },
  ledgerDesc: { fontSize: 12, color: '#64748b' }
});
