import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';

export default function SplashScreen({ navigation }: any) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Dashboard');
    }, 2500);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>N E T R A   A I</Text>
        <View style={styles.accentLine} />
      </View>
      <Text style={styles.subtitle}>Trust Beyond Connectivity</Text>
      <ActivityIndicator size="small" color="#6366f1" style={styles.loader} />
      <Text style={styles.footerText}>NHAI Workforce Authentication</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  logoContainer: { alignItems: 'center', marginBottom: 8 },
  logoText: { fontSize: 36, fontWeight: '900', color: '#ffffff', letterSpacing: 2 },
  accentLine: { height: 4, width: 80, backgroundColor: '#6366f1', marginTop: 10, borderRadius: 2 },
  subtitle: { fontSize: 15, color: '#94a3b8', fontStyle: 'italic', letterSpacing: 1 },
  loader: { marginTop: 40 },
  footerText: { position: 'absolute', bottom: 30, fontSize: 12, color: '#475569', letterSpacing: 1 }
});
