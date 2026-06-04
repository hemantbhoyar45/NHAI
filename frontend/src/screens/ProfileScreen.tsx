import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BiometricVault, EnrolledWorker } from '../features/storage/BiometricVault';
import { AttendanceLedger } from '../features/ledger/AttendanceLedger';
import { KeystoreService } from '../security/KeystoreService';
import { useToastStore } from '../store/toastStore';

export default function ProfileScreen() {
  const [worker, setWorker] = useState<EnrolledWorker | null>(null);
  const [deviceId, setDeviceId] = useState('');
  const [stats, setStats] = useState({ pending: 0, synced: 0, verified: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [w, s, d] = await Promise.all([
        BiometricVault.getMostRecent(),
        AttendanceLedger.getSyncStats(),
        KeystoreService.getDeviceId(),
      ]);
      setWorker(w);
      setStats(s);
      setDeviceId(d);
    } catch (e) {
      console.error('[Profile] load failed', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = () => {
    if (!worker) return;
    Alert.alert(
      'Withdraw Consent & Delete Data',
      `This permanently removes ${worker.name || worker.empId}'s biometric template and all local attendance records from this device (DPDP right to erasure). This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Full erasure: biometric template + local attendance ledger.
              await BiometricVault.deleteEmbedding(worker.empId);
              await AttendanceLedger.clearAll();
              useToastStore.getState().show('All data deleted from device', 'success');
              setWorker(null);
              setStats({ pending: 0, synced: 0, verified: 0, total: 0 });
            } catch {
              useToastStore.getState().show('Failed to delete data', 'error');
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2563eb" /></View>;
  }

  if (!worker) {
    return (
      <View style={styles.center}>
        <Ionicons name="person-circle-outline" size={64} color="#cbd5e1" />
        <Text style={styles.emptyTitle}>No Worker Enrolled</Text>
        <Text style={styles.emptySub}>Enroll a worker to see their profile here.</Text>
      </View>
    );
  }

  const d = new Date(worker.createdAt);
  const enrolledOn = isNaN(d.getTime()) ? '—' : d.toLocaleString();

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.headerCard}>
        <View style={styles.avatar}><Ionicons name="person" size={40} color="#ffffff" /></View>
        <Text style={styles.name}>{worker.name || 'Unnamed Worker'}</Text>
        <Text style={styles.empId}>{worker.empId}</Text>
        <View style={styles.chipRow}>
          <View style={[styles.chip, styles.chipGreen]}><Text style={styles.chipText}>Biometric Enrolled</Text></View>
          <View style={[styles.chip, styles.chipBlue]}><Text style={styles.chipText}>DPDP Consent ✓</Text></View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Attendance</Text>
      <View style={styles.statsRow}>
        <Stat label="Total" value={stats.total} color="#2563eb" />
        <Stat label="Pending" value={stats.pending} color="#f59e0b" />
        <Stat label="Synced" value={stats.synced + stats.verified} color="#10b981" />
      </View>

      <Text style={styles.sectionTitle}>Enrollment Details</Text>
      <Row icon="finger-print" label="Employee ID" value={worker.empId} />
      <Row icon="calendar" label="Enrolled On" value={enrolledOn} />
      <Row icon="phone-portrait" label="Device Binding (UUID)" value={deviceId} mono />
      <Row icon="lock-closed" label="Biometric Template" value="512-d · encrypted · on-device only" />

      <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
        <Ionicons name="trash" size={18} color="#ffffff" />
        <Text style={styles.deleteText}>Withdraw Consent & Delete My Data</Text>
      </TouchableOpacity>
      <Text style={styles.dpdpNote}>
        Under India's DPDP Act, you may withdraw consent and erase your biometric data from this device at any time.
      </Text>
    </ScrollView>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Row({ icon, label, value, mono }: { icon: any; label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color="#2563eb" />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={[styles.rowValue, mono && styles.mono]} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', padding: 24, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginTop: 8 },
  emptySub: { fontSize: 13, color: '#64748b', textAlign: 'center' },

  headerCard: { alignItems: 'center', backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 16, padding: 24, marginBottom: 20 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  name: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  empId: { fontSize: 14, color: '#2563eb', fontWeight: '600', marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  chipGreen: { backgroundColor: '#10b981' },
  chipBlue: { backgroundColor: '#2563eb' },
  chipText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },

  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 6 },

  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statBox: { flex: 1, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold' },
  statLabel: { fontSize: 12, color: '#64748b', marginTop: 2 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 12, color: '#64748b' },
  rowValue: { fontSize: 14, color: '#1e293b', fontWeight: '600', marginTop: 1 },
  mono: { fontFamily: 'monospace', fontSize: 12 },

  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#ef4444', paddingVertical: 14, borderRadius: 10, marginTop: 28 },
  deleteText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  dpdpNote: { fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 10, lineHeight: 16 },
});
