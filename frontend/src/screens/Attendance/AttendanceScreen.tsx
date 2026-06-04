import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AttendanceLedger, AttendanceLedgerRow } from '../../features/ledger/AttendanceLedger';

function formatTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: '', time: iso };
  return {
    date: d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
    time: d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
  };
}

function syncColor(status: string) {
  if (status === 'verified') return '#10b981';
  if (status === 'synced') return '#6366f1';
  return '#f59e0b';
}

export default function AttendanceScreen({ navigation }: any) {
  const [logs, setLogs] = useState<AttendanceLedgerRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await AttendanceLedger.getRecords();
      setLogs(rows);
    } catch (e) {
      console.error('[AttendanceScreen] failed to load ledger', e);
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={styles.container}>
      {/* Mark Attendance CTA */}
      <TouchableOpacity
        style={styles.markBtn}
        onPress={() => navigation.navigate('FaceAuth')}
        activeOpacity={0.85}
      >
        <View style={styles.markIconCircle}>
          <Ionicons name="scan" size={26} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.markTitle}>Mark Attendance</Text>
          <Text style={styles.markSub}>Tap to start biometric verification</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#6366f1" />
      </TouchableOpacity>

      {/* Chain integrity banner */}
      <View style={styles.chainBanner}>
        <Ionicons name="shield-checkmark" size={13} color="#10b981" />
        <Text style={styles.chainBannerText}> SHA-256 Tamper-Evident Ledger</Text>
      </View>

      {/* History list */}
      <FlatList
        data={logs}
        keyExtractor={(item) => item.record_id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
        }
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={40} color="#334155" />
              <Text style={styles.emptyText}>No attendance records yet.</Text>
              <Text style={styles.emptySub}>Mark attendance to create the first ledger block.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const { date, time } = formatTime(item.timestamp);
          const isGenesis = item.prev_hash === 'genesis_hash_0000000000';
          return (
            <View style={styles.card}>
              <View style={styles.cardRow}>
                <Text style={styles.empId}>{item.employee_id}</Text>
                <View style={[styles.badge, { backgroundColor: syncColor(item.sync_status) }]}>
                  <Text style={styles.badgeText}>{item.sync_status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaText}>{date} • {time}</Text>
                <Text style={styles.metaText}>
                  Trust: <Text style={styles.trustScore}>{item.trust_score}</Text>
                </Text>
              </View>
              <View style={styles.hashBox}>
                <Text style={styles.hashText}>
                  {(item.record_hash || '').substring(0, 10)}… | {isGenesis ? 'Genesis' : 'Chained'}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    margin: 16,
    padding: 18,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#6366f1',
  },
  markIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  markTitle: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
  markSub: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  chainBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#334155',
  },
  chainBannerText: { color: '#10b981', fontSize: 11, fontWeight: 'bold' },
  list: { padding: 16, flexGrow: 1 },
  card: {
    backgroundColor: '#1e293b',
    padding: 14,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  empId: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  metaText: { fontSize: 12, color: '#64748b' },
  trustScore: { color: '#ffffff', fontWeight: 'bold' },
  hashBox: { backgroundColor: '#0f172a', padding: 6, borderRadius: 4 },
  hashText: { fontFamily: 'monospace', fontSize: 10, color: '#475569' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { color: '#94a3b8', fontSize: 15, fontWeight: '600', marginTop: 12 },
  emptySub: { color: '#475569', fontSize: 12, marginTop: 6, textAlign: 'center' },
});
