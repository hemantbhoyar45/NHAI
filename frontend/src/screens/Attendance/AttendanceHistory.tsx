import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';

export default function AttendanceHistory() {
  // Simulated offline hash-chained ledger
  const logs = [
    { id: '1', emp: 'NHAI-2026-981', time: '10:05 AM', date: '03 Jun', trust: 92, sync: 'verified', hash: '8f2a1b3c' },
    { id: '2', emp: 'NHAI-2026-104', time: '09:54 AM', date: '03 Jun', trust: 85, sync: 'synced', hash: '5e4d2a1b' },
    { id: '3', emp: 'NHAI-2026-550', time: '09:48 AM', date: '03 Jun', trust: 64, sync: 'pending', hash: '7c9f3e4d' }
  ];

  const getSyncColor = (status: string) => {
    if (status === 'verified') return '#10b981'; // Green
    if (status === 'synced') return '#6366f1'; // Indigo
    return '#f59e0b'; // Amber
  };

  return (
    <View style={styles.container}>
      <View style={styles.chainBanner}>
        <Text style={styles.chainBannerText}>🔐 Tamper-Evident SHA-256 Ledger Verified</Text>
      </View>

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <Text style={styles.empId}>{item.emp}</Text>
              <View style={[styles.badge, { backgroundColor: getSyncColor(item.sync) }]}>
                <Text style={styles.badgeText}>{item.sync}</Text>
              </View>
            </View>
            
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{item.date} • {item.time}</Text>
              <Text style={styles.metaText}>Trust Score: <Text style={styles.trustScore}>{item.trust}</Text></Text>
            </View>

            <View style={styles.hashBox}>
              <Text style={styles.hashText}>SHA-256: {item.hash} → Link: {item.id === '1' ? 'Genesis' : 'Linked'}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  chainBanner: { backgroundColor: '#1e293b', padding: 12, alignItems: 'center', borderBottomWidth: 1, borderColor: '#334155' },
  chainBannerText: { color: '#10b981', fontSize: 12, fontWeight: 'bold' },
  list: { padding: 16 },
  card: { backgroundColor: '#1e293b', padding: 14, borderRadius: 8, marginBottom: 14, borderWidth: 1, borderColor: '#334155' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  empId: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#ffffff', textTransform: 'uppercase' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  metaText: { fontSize: 12, color: '#64748b' },
  trustScore: { color: '#ffffff', fontWeight: 'bold' },
  hashBox: { backgroundColor: '#0f172a', padding: 6, borderRadius: 4 },
  hashText: { fontFamily: 'monospace', fontSize: 10, color: '#475569' }
});
