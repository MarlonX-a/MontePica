import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { createPoller } from '@/shared/realtime/poller';

// Default refresh for screens that must reflect what other roles do (orders, tables, bills).
export const LIVE_INTERVAL_MS = 5000;

/**
 * Calls `refresh` while the screen is focused and the app is in the foreground,
 * so changes made by the client, the waiter or the admin show up without a manual reload.
 */
export default function useLivePolling(refresh, intervalMs = LIVE_INTERVAL_MS) {
  const latest = useRef(refresh);
  const poller = useRef(null);

  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);

  useFocusEffect(
    useCallback(() => {
      const instance = createPoller({ run: () => latest.current(), intervalMs });
      poller.current = instance;
      if (AppState.currentState === 'active') void instance.start();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void instance.start();
        else instance.stop();
      });
      return () => {
        subscription.remove();
        instance.stop();
        poller.current = null;
      };
    }, [intervalMs]),
  );
}
