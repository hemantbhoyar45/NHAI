import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';

export default function FaceAuthentication({ navigation }: any) {
  const [empId, setEmpId] = useState('');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>1:1 Verification</Text>
      <Text style={styles.subtitle}>Enter Employee ID to verify identity offline.</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Employee ID</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. NHAI-2026-981" 
          placeholderTextColor="#475569"
          value={empId}
          onChangeText={setEmpId}
        />
      </View>

      <TouchableOpacity 
        style={[styles.btn, !empId && styles.btnDisabled]}
        disabled={!empId}
        onPress={() => navigation.navigate('Liveness', { empId })}
      >
        <Text style={styles.btnText}>Proceed to Scan</Text>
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
  btn: { backgroundColor: '#10b981', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnDisabled: { backgroundColor: '#334155', opacity: 0.6 },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' }
});
