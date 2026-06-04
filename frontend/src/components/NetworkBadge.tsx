import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNetworkStore } from '../store/networkStore';

/**
 * Persistent app-wide connectivity badge (top-right). Turns red "OFFLINE" when
 * the backend is unreachable — visible on every screen, including the face-auth
 * camera, so a demo viewer can see that verification runs with no network.
 * Non-interactive overlay.
 */
export default function NetworkBadge() {
  const online = useNetworkStore((s) => s.online);
  if (online === null) return null; // still checking — show nothing

  return (
    <View style={[styles.badge, online ? styles.online : styles.offline]} pointerEvents="none">
      <View style={styles.dot} />
      <Text style={styles.text}>{online ? 'ONLINE' : 'OFFLINE'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 46,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 1001,
    elevation: 1001,
  },
  online: { backgroundColor: '#10b981' },
  offline: { backgroundColor: '#ef4444' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffffff' },
  text: { fontSize: 12, fontWeight: 'bold', color: '#ffffff', letterSpacing: 0.5 },
});
