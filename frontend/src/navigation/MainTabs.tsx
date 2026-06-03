import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import DashboardScreen from '../screens/DashboardScreen';
import AttendanceHistory from '../screens/Attendance/AttendanceHistory';
import SyncStatusScreen from '../screens/SyncStatusScreen'; // We will create this next

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName: any;
          if (route.name === 'Check-In') iconName = 'camera';
          else if (route.name === 'History') iconName = 'list';
          else if (route.name === 'Sync') iconName = 'cloud-upload';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: { backgroundColor: '#1e293b', borderTopWidth: 0, height: 60, paddingBottom: 10 },
        headerStyle: { backgroundColor: '#1e293b' },
        headerTintColor: '#ffffff',
      })}
    >
      <Tab.Screen name="Check-In" component={DashboardScreen} />
      <Tab.Screen name="History" component={AttendanceHistory} />
      <Tab.Screen name="Sync" component={SyncStatusScreen} />
    </Tab.Navigator>
  );
}
