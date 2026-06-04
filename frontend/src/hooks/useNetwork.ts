import { useState, useEffect } from 'react';

/**
 * Hook to track network availability.
 * In a full production app, this would use `@react-native-community/netinfo`.
 */
export function useNetwork(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  // TODO: Add NetInfo listener here

  return isOnline;
}
