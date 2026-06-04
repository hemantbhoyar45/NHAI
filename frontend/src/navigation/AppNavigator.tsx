import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import MainTabs from './MainTabs';
import ConsentScreen from '../screens/Enrollment/ConsentScreen';
import EmployeeEnrollment from '../screens/Enrollment/EmployeeEnrollment';
import CaptureFace from '../screens/Enrollment/CaptureFace';
import FaceAuthentication from '../screens/Authentication/FaceAuthentication';
import ActiveChallengeScreen from '../screens/Authentication/ActiveChallengeScreen';
import LivenessScreen from '../screens/Authentication/LivenessScreen';
import TrustScoreScreen from '../screens/Authentication/TrustScoreScreen';
import AttendanceHistory from '../screens/Attendance/AttendanceHistory';
import { useAutoSync } from '../features/sync/useAutoSync';

const Stack = createNativeStackNavigator();

export function AppNavigator() {
  // Automatically flush the offline ledger on start / foreground / reconnect.
  useAutoSync();

  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: '#2563eb' },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontWeight: 'bold', color: '#ffffff' },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="Consent" component={ConsentScreen} options={{ title: 'DPDP Consent Form' }} />
        <Stack.Screen name="EmployeeEnrollment" component={EmployeeEnrollment} options={{ title: 'Enrollment Details' }} />
        <Stack.Screen name="CaptureFace" component={CaptureFace} options={{ title: 'Face Enrollment Scan' }} />
        <Stack.Screen name="FaceAuth" component={FaceAuthentication} options={{ title: 'Face Scan Attendance' }} />
        <Stack.Screen name="ActiveChallenge" component={ActiveChallengeScreen} options={{ title: 'Active Verification' }} />
        <Stack.Screen name="Liveness" component={LivenessScreen} options={{ title: 'Liveness Verification' }} />
        <Stack.Screen name="TrustScore" component={TrustScoreScreen} options={{ title: 'Trust Score Result' }} />
        <Stack.Screen name="AttendanceHistory" component={AttendanceHistory} options={{ title: 'Offline Ledger History' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
