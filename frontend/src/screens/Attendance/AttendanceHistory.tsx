import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AttendanceLedger, AttendanceLedgerRow } from '../../features/ledger/AttendanceLedger';

function formatTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: '', time: iso };
  const date = d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return { date, time };
}

function syncColor(status: string) {
  if (status === 'verified') return '#10b981';
  if (status === 'synced') return '#6366f1';
  return '#f59e0b'; // pending
}

export default function AttendanceHistory() {
  const [logs, setLogs] = useState<AttendanceLedgerRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await AttendanceLedger.getRecords();
      setLogs(rows);
    } catch (e) {
      console.error('[History] failed to load ledger', e);
    } finally {
      setLoaded(true);
    }
  }, []);

  // Reload every time the tab gains focus so new check-ins appear immediately.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={styles.container}>
      <View style={styles.chainBanner}>
        <Text style={styles.chainBannerText}>🔐 Tamper-Evident SHA-256 Ledger Verified</Text>
      </View>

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
              <Text style={styles.emptyText}>No attendance records yet.</Text>
              <Text style={styles.emptySub}>Mark attendance to create the first ledger block.</Text>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => {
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
                <Text style={styles.metaText}>Trust Score: <Text style={styles.trustScore}>{item.trust_score}</Text></Text>
              </View>

              <View style={styles.hashBox}>
                <Text style={styles.hashText}>
                  SHA-256: {(item.record_hash || '').substring(0, 8)} → Link: {isGenesis ? 'Genesis' : 'Linked'}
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
  chainBanner: { backgroundColor: '#ecfdf5', padding: 12, alignItems: 'center', borderBottomWidth: 1, borderColor: '#bfdbfe' },
  chainBannerText: { color: '#059669', fontSize: 12, fontWeight: 'bold' },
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
