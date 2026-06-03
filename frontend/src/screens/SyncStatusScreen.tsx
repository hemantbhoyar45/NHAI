import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SyncStatusScreen() {
  const syncStats = [
    { id: '1', label: 'Pending Local Records', value: '3', icon: 'document-text', color: '#f59e0b' },
    { id: '2', label: 'Successfully Synced', value: '128', icon: 'checkmark-circle', color: '#10b981' },
    { id: '3', label: 'Last Sync Attempt', value: '2 mins ago', icon: 'time', color: '#6366f1' },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cloud Synchronization</Text>
      
      {syncStats.map(item => (
        <View key={item.id} style={styles.card}>
          <Ionicons name={item.icon as any} size={24} color={item.color} />
          <View style={styles.cardContent}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>
        </View>
      ))}

      <View style={styles.statusBox}>
        <Ionicons name="wifi" size={20} color="#10b981" />
        <Text style={styles.statusText}>Network Status: Online (Ready to Sync)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20 },
  title: { color: '#ffffff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', padding: 20, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#334155' },
  cardContent: { marginLeft: 15 },
  label: { color: '#94a3b8', fontSize: 13 },
  value: { color: '#ffffff', fontSize: 18, fontWeight: 'bold', marginTop: 2 },
  statusBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, padding: 15, backgroundColor: '#064e3b', borderRadius: 8 },
  statusText: { color: '#10b981', marginLeft: 10, fontWeight: '600' }
});
