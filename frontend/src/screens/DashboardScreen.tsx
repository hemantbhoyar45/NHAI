import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AttendanceLedger } from '../features/ledger/AttendanceLedger';
import { apiClient } from '../api/apiClient';

interface DashboardMetrics {
  attendance_count: number;
  trust_statistics: {
    median_trust_score: number;
    verified_low_risk: number;
    detected_high_risk: number;
  };
}

export default function DashboardScreen({ navigation }: any) {
  const [avgTrust, setAvgTrust] = useState<number | null>(null);
  const [successes, setSuccesses] = useState(0);
  const [pendingSync, setPendingSync] = useState(0);
  const [isOnline, setIsOnline] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadLocal = async () => {
        try {
          const [rows, stats] = await Promise.all([
            AttendanceLedger.getRecords(),
            AttendanceLedger.getSyncStats(),
          ]);
          if (!active) return;
          setSuccesses(rows.length);
          setPendingSync(stats.pending);
          if (rows.length > 0) {
            const avg = rows.reduce((s, r) => s + (r.trust_score || 0), 0) / rows.length;
            setAvgTrust(Math.round(avg));
          } else {
            setAvgTrust(null);
          }
        } catch (e) {
          console.error('[Dashboard] local stats load failed', e);
        }
      };

      const loadRemote = async () => {
        try {
          const res = await apiClient.get<DashboardMetrics>('/api/v1/dashboard');
          if (!active) return;
          const m = res.data;
          setSuccesses(m.attendance_count);
          setAvgTrust(m.trust_statistics.median_trust_score || null);
          setIsOnline(true);
        } catch {
          // Offline or backend unreachable — local data already loaded above
          setIsOnline(false);
        }
      };

      loadLocal();
      loadRemote();

      return () => { active = false; };
    }, [])
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>NHAI Field Operations</Text>
        <View style={styles.headerRow}>
          <Text style={styles.subGreeting}>Workforce Identity Verification</Text>
          <View style={[styles.onlineDot, { backgroundColor: isOnline ? '#10b981' : '#64748b' }]} />
        </View>
      </View>

      {/* Main Action Card */}
      <TouchableOpacity
        style={styles.actionCard}
        onPress={() => navigation.navigate('FaceAuth')}
      >
        <View style={styles.actionIconCircle}>
          <Ionicons name="scan" size={32} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Mark Attendance</Text>
          <Text style={styles.actionSub}>Starts Biometric Pipeline</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#6366f1" />
      </TouchableOpacity>

      {/* Stats Section with Cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { borderLeftColor: '#10b981' }]}>
          <Text style={styles.statLabel}>Avg Trust</Text>
          <Text style={styles.statValue}>{avgTrust === null ? '—' : `${avgTrust}%`}</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#6366f1' }]}>
          <Text style={styles.statLabel}>Records</Text>
          <Text style={styles.statValue}>{successes}</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: pendingSync > 0 ? '#f59e0b' : '#334155' }]}>
          <Text style={styles.statLabel}>Pending Sync</Text>
          <Text style={[styles.statValue, pendingSync > 0 && { color: '#f59e0b' }]}>{pendingSync}</Text>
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
        <Text style={styles.infoText}>
          {isOnline ? 'Live data from cloud.' : 'Offline — local ledger active.'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', padding: 15 },
  header: { marginVertical: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
  subGreeting: { fontSize: 14, color: '#64748b' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
  actionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', padding: 25, borderRadius: 16, borderWidth: 1, borderColor: '#dbeafe', borderLeftWidth: 5, borderLeftColor: '#2563eb', marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  actionIconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  actionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  actionSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statCard: { width: '31%', backgroundColor: '#f0f9ff', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#bfdbfe', borderLeftWidth: 4 },
  statLabel: { color: '#64748b', fontSize: 11, fontWeight: '600' },
  statValue: { color: '#1e293b', fontSize: 20, fontWeight: 'bold', marginTop: 5 },
  secondaryCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f9ff', padding: 18, borderRadius: 12, justifyContent: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#bfdbfe' },
  secondaryText: { color: '#1e293b', marginLeft: 10, fontWeight: '600' },
  infoBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  infoText: { color: '#64748b', fontSize: 11, marginLeft: 8 }
});


