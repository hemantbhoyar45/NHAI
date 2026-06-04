import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useSyncStatusStore } from '../store/syncStatusStore';

/**
 * Top-of-screen banner that surfaces the auto-sync moment:
 *   - "Reconnected — syncing…" while a flush is in progress
 *   - "Synced N record(s) to cloud" briefly after success
 * Driven by useSyncStatusStore (set by useAutoSync). Non-interactive overlay.
 */
export default function SyncBanner() {
  const phase = useSyncStatusStore((s) => s.phase);
  const count = useSyncStatusStore((s) => s.count);
  const reset = useSyncStatusStore((s) => s.reset);

  useEffect(() => {
    if (phase === 'done') {
      const t = setTimeout(() => reset(), 3000);
      return () => clearTimeout(t);
    }
  }, [phase, reset]);

  if (phase === 'idle') return null;

  const syncing = phase === 'syncing';
  return (
    <View style={[styles.banner, syncing ? styles.syncing : styles.done]} pointerEvents="none">
      {syncing ? (
        <ActivityIndicator color="#ffffff" size="small" />
      ) : (
        <Text style={styles.icon}>✓</Text>
      )}
      <Text style={styles.text}>
        {syncing
          ? 'Reconnected — syncing…'
          : `Synced ${count} record${count === 1 ? '' : 's'} to cloud`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 48, // clear the status bar
    paddingBottom: 12,
    zIndex: 1000,
    elevation: 1000,
  },
  syncing: { backgroundColor: '#2563eb' },
  done: { backgroundColor: '#10b981' },
  icon: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
  text: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
});
