import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function DashboardScreen({ navigation }: any) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>NHAI Field Operations</Text>
        <Text style={styles.subGreeting}>Workforce Identity Verification</Text>
      </View>

      {/* Main Action Card */}
      <TouchableOpacity 
        style={styles.actionCard}
        onPress={() => navigation.navigate('FaceAuth')}
      >
        <View style={styles.actionIconCircle}>
          <Ionicons name="scan" size={32} color="#ffffff" />
        </View>
        <View>
          <Text style={styles.actionTitle}>Mark Attendance</Text>
          <Text style={styles.actionSub}>Starts Biometric Pipeline</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#6366f1" style={{ marginLeft: 'auto' }} />
      </TouchableOpacity>

      {/* Stats Section with Cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { borderLeftColor: '#10b981' }]}>
          <Text style={styles.statLabel}>Avg Trust</Text>
          <Text style={styles.statValue}>94%</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#6366f1' }]}>
          <Text style={styles.statLabel}>Successes</Text>
          <Text style={styles.statValue}>28</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.secondaryCard}
        onPress={() => navigation.navigate('Consent')}
      >
        <Ionicons name="person-add" size={22} color="#94a3b8" />
        <Text style={styles.secondaryText}>Enroll New Employee</Text>
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <Ionicons name="shield-checkmark" size={18} color="#64748b" />
        <Text style={styles.infoText}>Tamper-evident offline ledger active.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 15 },
  header: { marginVertical: 20 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#ffffff' },
  subGreeting: { fontSize: 14, color: '#94a3b8', marginTop: 4 },
  actionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', padding: 25, borderRadius: 16, borderLeftWidth: 5, borderLeftColor: '#6366f1', marginBottom: 20 },
  actionIconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#6366f1', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  actionTitle: { fontSize: 18, fontWeight: 'bold', color: '#ffffff' },
  actionSub: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statCard: { width: '48%', backgroundColor: '#1e293b', padding: 20, borderRadius: 12, borderLeftWidth: 4 },
  statLabel: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
  statValue: { color: '#ffffff', fontSize: 24, fontWeight: 'bold', marginTop: 5 },
  secondaryCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', padding: 18, borderRadius: 12, justifyContent: 'center', marginBottom: 20 },
  secondaryText: { color: '#ffffff', marginLeft: 10, fontWeight: '600' },
  infoBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  infoText: { color: '#64748b', fontSize: 11, marginLeft: 8 }
});
