import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuthPipelineStore } from '../store/authPipelineStore';
import { AuthState } from '../types/auth-pipeline';
import * as Haptics from 'expo-haptics';

export default function PipelineHUD() {
  const { currentState, trustResult, error } = useAuthPipelineStore();

  useEffect(() => {
    if (trustResult && trustResult.category === 'HIGH_TRUST') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (trustResult && trustResult.category === 'REJECT') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [trustResult]);

  const getStatusText = () => {
    switch (currentState) {
      case AuthState.IDLE: return 'Ready';
      case AuthState.DETECTING: return 'Position Face in Oval';
      case AuthState.ALIGNING: return 'Hold Still...';
      case AuthState.PROCESSING_LIVENESS: return 'Verifying Liveness...';
      case AuthState.EXTRACTING_FEATURES: return 'Extracting Features...';
      case AuthState.MATCHING: return 'Matching Identity...';
      case AuthState.CALCULATING_TRUST: return 'Calculating Trust Score...';
      case AuthState.DECISION: 
        if (trustResult) return `Decision: ${trustResult.category} (${trustResult.score}%)`;
        return 'Complete';
      default: return 'Scanning...';
    }
  };

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.banner}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
      
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 50,
  },
  banner: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.95)',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  errorText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  }
});
