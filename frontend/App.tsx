import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import SyncBanner from './src/components/SyncBanner';
import NetworkBadge from './src/components/NetworkBadge';
import Toast from './src/components/Toast';

export default function App() {
  return (
    <>
      <AppNavigator />
      <NetworkBadge />
      <SyncBanner />
      <Toast />
      <StatusBar style="light" />
    </>
  );
}
