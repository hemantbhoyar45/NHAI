import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useToastStore } from '../store/toastStore';

const COLORS: Record<string, string> = {
  success: '#10b981',
  error: '#ef4444',
  info: '#2563eb',
};

/**
 * Bottom-of-screen transient toast (auto-dismiss). Driven by useToastStore.
 * Positioned at the bottom so it never collides with the top NetworkBadge /
 * SyncBanner. Non-interactive overlay.
 */
export default function Toast() {
  const id = useToastStore((s) => s.id);
  const message = useToastStore((s) => s.message);
  const type = useToastStore((s) => s.type);
  const hide = useToastStore((s) => s.hide);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => hide(), 2800);
    return () => clearTimeout(t);
  }, [id, message, hide]);

  if (!message) return null;

  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={[styles.toast, { backgroundColor: COLORS[type] ?? COLORS.info }]}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 2000,
    elevation: 2000,
  },
  toast: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    maxWidth: '90%',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  text: { color: '#ffffff', fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
});
