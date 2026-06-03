import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';

export default function EmployeeEnrollment({ navigation }: any) {
  const [empId, setEmpId] = useState('');
  const [name, setName] = useState('');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Register Profile</Text>
      <Text style={styles.subtitle}>Enter worker details before starting face enrollment scans.</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Employee ID (Org Issued)</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. NHAI-2026-981" 
          placeholderTextColor="#475569"
          value={empId}
          onChangeText={setEmpId}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Worker Full Name</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. Amit Kumar" 
          placeholderTextColor="#475569"
          value={name}
          onChangeText={setName}
        />
      </View>

      <TouchableOpacity 
        style={[styles.btn, (!empId || !name) && styles.btnDisabled]}
        disabled={!empId || !name}
        onPress={() => navigation.navigate('CaptureFace', { empId, name })}
      >
        <Text style={styles.btnText}>Open Biometric Capture</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#ffffff', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#94a3b8', marginBottom: 25 },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 13, color: '#cbd5e1', fontWeight: '600', marginBottom: 8 },
  input: { backgroundColor: '#1e293b', color: '#ffffff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#334155', fontSize: 14 },
  btn: { backgroundColor: '#6366f1', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnDisabled: { backgroundColor: '#334155', opacity: 0.6 },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' }
});
