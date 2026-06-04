import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';

export default function ConsentScreen({ navigation }: any) {
  const [biometricsConsent, setBiometricsConsent] = useState(false);
  const [gpsConsent, setGpsConsent] = useState(false);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headline}>Consent for Collection of Sensitive Biometric Information</Text>
      
      <Text style={styles.para}>
        In compliance with India's **Digital Personal Data Protection (DPDP) Act, 2023**, NHAI Netra AI requires your explicit consent prior to processing any face credentials.
      </Text>

      <View style={styles.ruleBox}>
        <Text style={styles.ruleHeader}>🔒 Data Protection Safeguards</Text>
        <Text style={styles.bullet}>• Face biometric data is converted to an encrypted numerical vector (embedding) instantly upon capture.</Text>
        <Text style={styles.bullet}>• **No raw photos are stored on the device or uploaded to the cloud.**</Text>
        <Text style={styles.bullet}>• Biometric matching is strictly **1:1** to confirm identity locally.</Text>
        <Text style={styles.bullet}>• You have the right to withdraw this consent at any time.</Text>
      </View>

      {/* Toggles */}
      <View style={styles.toggleRow}>
        <View style={styles.toggleTextCol}>
          <Text style={styles.toggleTitle}>Biometric Template Processing</Text>
          <Text style={styles.toggleSubtitle}>Consent to scan face and save encrypted mathematical representation.</Text>
        </View>
        <Switch 
          value={biometricsConsent} 
          onValueChange={setBiometricsConsent} 
          trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleTextCol}>
          <Text style={styles.toggleTitle}>Offline GPS Capture</Text>
          <Text style={styles.toggleSubtitle}>Consent to log geolocations locally for worksite bounds validation.</Text>
        </View>
        <Switch 
          value={gpsConsent} 
          onValueChange={setGpsConsent} 
          trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
        />
      </View>

      {/* Button */}
      <TouchableOpacity 
        style={[styles.btn, (!biometricsConsent || !gpsConsent) && styles.btnDisabled]}
        disabled={!biometricsConsent || !gpsConsent}
        onPress={() => navigation.navigate('EmployeeEnrollment')}
      >
        <Text style={styles.btnText}>Accept & Proceed</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 20 },
  headline: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 12, lineHeight: 24 },
  para: { fontSize: 13, color: '#64748b', lineHeight: 20, marginBottom: 20 },
  ruleBox: { backgroundColor: '#f0f9ff', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#bfdbfe', marginBottom: 24 },
  ruleHeader: { fontSize: 14, fontWeight: 'bold', color: '#1e5a96', marginBottom: 10 },
  bullet: { fontSize: 12, color: '#475569', lineHeight: 18, marginBottom: 8 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0f9ff', padding: 14, borderRadius: 8, marginBottom: 14, borderWidth: 1, borderColor: '#bfdbfe' },
  toggleTextCol: { flex: 1, marginRight: 15 },
  toggleTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' },
  toggleSubtitle: { fontSize: 11, color: '#64748b', marginTop: 4, lineHeight: 14 },
  btn: { backgroundColor: '#2563eb', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15, marginBottom: 30 },
  btnDisabled: { backgroundColor: '#cbd5e1', opacity: 0.6 },
  btnText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' }
});
