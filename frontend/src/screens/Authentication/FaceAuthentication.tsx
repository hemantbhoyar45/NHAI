import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import VisionCameraView from '../../components/VisionCameraView';
import PipelineHUD from '../../components/PipelineHUD';
import ErrorBoundary from '../../components/ErrorBoundary';
import { modelManager } from '../../services/ml/ModelManager';
import { useAuthPipelineStore } from '../../store/authPipelineStore';
import { AttendanceLedger } from '../../features/ledger/AttendanceLedger';

export default function FaceAuthentication({ route, navigation }: any) {
  const { empId = 'NHAI-TEST-981' } = route?.params || {};
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  
  // Listen to Trust Results
  const trustResult = useAuthPipelineStore(state => state.trustResult);

  useEffect(() => {
    let mounted = true;
    
    const initModels = async () => {
      try {
        await modelManager.initialize();
        if (mounted) setIsInitializing(false);
      } catch (err) {
        if (mounted) {
          setInitError("Failed to load ML models. Ensure models are bundled.");
          setIsInitializing(false);
        }
      }
    };

    initModels();
    return () => { mounted = false; };
  }, []);

  // Ledger Writing Effect
  useEffect(() => {
    if (trustResult && trustResult.category === 'HIGH_TRUST') {
      const commitAttendance = async () => {
        try {
          // Dummy Offline GPS location for now
          const geo = { lat: 28.7041, lng: 77.1025, accuracy: 10 };
          await AttendanceLedger.writeSecureRecord(empId, trustResult, geo);
          
          // Delay to let worker see the success HUD before popping
          setTimeout(() => {
            navigation.navigate('Main', { screen: 'History' });
            useAuthPipelineStore.getState().reset();
          }, 1500);
        } catch (e) {
          console.error("Ledger Commit Failed", e);
        }
      };
      commitAttendance();
    }
  }, [trustResult, navigation, empId]);

  if (isInitializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Initializing Neural Engine...</Text>
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{color: '#ef4444'}}>{initError}</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        <VisionCameraView />
        <PipelineHUD />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1, 
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: '#94a3b8',
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600'
  }
});
