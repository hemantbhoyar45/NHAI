import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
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

  const confirmClear = useCallback(() => {
    Alert.alert(
      'Clear Attendance History',
      'Remove all local ledger records from this device? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await AttendanceLedger.clearAll();
            await load();
          },
        },
      ],
    );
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
        <View style={styles.chainBannerLeft}>
          <Ionicons name="shield-checkmark" size={13} color="#10b981" />
          <Text style={styles.chainBannerText}> SHA-256 Tamper-Evident Ledger</Text>
        </View>
        {logs.length > 0 && (
          <TouchableOpacity onPress={confirmClear} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="trash-outline" size={15} color="#94a3b8" />
          </TouchableOpacity>
        )}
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
  container: { flex: 1, backgroundColor: '#ffffff' },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 18,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
    borderWidth: 1,
    borderColor: '#dbeafe',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  markIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  markTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  markSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  chainBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ecfdf5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#bfdbfe',
  },
  chainBannerLeft: { flexDirection: 'row', alignItems: 'center' },
  chainBannerText: { color: '#10b981', fontSize: 11, fontWeight: 'bold' },
  list: { padding: 16, flexGrow: 1 },
  card: {
    backgroundColor: '#f0f9ff',
    padding: 14,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  empId: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  metaText: { fontSize: 12, color: '#64748b' },
  trustScore: { color: '#1e293b', fontWeight: 'bold' },
  hashBox: { backgroundColor: '#e0e7ff', padding: 6, borderRadius: 4 },
  hashText: { fontFamily: 'monospace', fontSize: 10, color: '#64748b' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { color: '#64748b', fontSize: 15, fontWeight: '600', marginTop: 12 },
  emptySub: { color: '#64748b', fontSize: 12, marginTop: 6, textAlign: 'center' },
});
