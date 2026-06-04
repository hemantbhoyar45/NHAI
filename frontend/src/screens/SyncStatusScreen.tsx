import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AttendanceLedger } from '../features/ledger/AttendanceLedger';
import { SyncManager } from '../features/sync/SyncManager';

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const then = new Date(iso).getTime();
  if (isNaN(then)) return 'Never';
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  return `${Math.floor(hrs / 24)} day(s) ago`;
}

// Lightweight reachability check (no native dependency).
async function checkOnline(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    await fetch('https://clients3.google.com/generate_204', { signal: ctrl.signal });
    clearTimeout(t);
    return true;
  } catch {
    return false;
  }
}

export default function SyncStatusScreen() {
  const [pending, setPending] = useState(0);
  const [synced, setSynced] = useState(0);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [stats, last] = await Promise.all([
        AttendanceLedger.getSyncStats(),
        AttendanceLedger.getLastSync(),
      ]);
      setPending(stats.pending);
      setSynced(stats.synced);
      setLastSync(last);
      setOnline(await checkOnline());
    } catch (e) {
      console.error('[Sync] load failed', e);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onSync = useCallback(async () => {
    setSyncing(true);
    try {
      const isOnline = await checkOnline();
      setOnline(isOnline);
      if (!isOnline) {
        Alert.alert('Offline', 'No network connection. Records will sync when back online.');
        return;
      }
      const flushed = await SyncManager.executeSync();
      await load();
      Alert.alert('Sync Complete', flushed > 0 ? `${flushed} record(s) synced to cloud.` : 'Already up to date.');
    } catch (e) {
      Alert.alert('Sync Failed', 'Could not sync records.');
    } finally {
      setSyncing(false);
    }
  }, [load]);

  const cards = [
    { label: 'Pending Local Records', value: String(pending), icon: 'document-text', color: '#f59e0b' },
    { label: 'Successfully Synced', value: String(synced), icon: 'checkmark-circle', color: '#10b981' },
    { label: 'Last Sync Attempt', value: timeAgo(lastSync), icon: 'time', color: '#6366f1' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 20 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />}
    >
      <Text style={styles.title}>Cloud Synchronization</Text>

      {cards.map((item) => (
        <View key={item.label} style={styles.card}>
          <Ionicons name={item.icon as any} size={24} color={item.color} />
          <View style={styles.cardContent}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>
        </View>
      ))}

      <View style={[styles.statusBox, { backgroundColor: online === false ? '#fee2e2' : '#ecfdf5' }]}>
        <Ionicons name={online === false ? 'cloud-offline' : 'wifi'} size={20} color={online === false ? '#ef4444' : '#10b981'} />
        <Text style={[styles.statusText, { color: online === false ? '#dc2626' : '#059669' }]}>
          {online === null ? 'Checking network…' : online ? 'Network Status: Online (Ready to Sync)' : 'Network Status: Offline'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.syncBtn, (syncing || pending === 0) && styles.syncBtnDisabled]}
        onPress={onSync}
        disabled={syncing || pending === 0}
      >
        {syncing ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <>
            <Ionicons name="cloud-upload" size={18} color="#ffffff" />
            <Text style={styles.syncBtnText}>{pending === 0 ? 'All Synced' : `Sync ${pending} Record${pending === 1 ? '' : 's'} Now`}</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  title: { color: '#1e293b', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f9ff', padding: 20, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#bfdbfe' },
  cardContent: { marginLeft: 15 },
  label: { color: '#64748b', fontSize: 13 },
  value: { color: '#1e293b', fontSize: 18, fontWeight: 'bold', marginTop: 2 },
  statusBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 5, padding: 15, borderRadius: 8 },
  statusText: { marginLeft: 10, fontWeight: '600' },
  syncBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2563eb', padding: 16, borderRadius: 10, marginTop: 20 },
  syncBtnDisabled: { backgroundColor: '#cbd5e1', opacity: 0.7 },
  syncBtnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold', marginLeft: 10 },
});
