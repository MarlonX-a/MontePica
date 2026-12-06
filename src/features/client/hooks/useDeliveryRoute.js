import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { fetchDeliveryRoute } from '@/features/client/api/routingApi';
import { getSessionSnapshot, subscribeToSession } from '@/shared/session/sessionStore';

const TIMEOUT_MS = 10000;
const IDLE = { loading: false, route: null, error: '' };

export default function useDeliveryRoute(origin, destination) {
  const [state, setState] = useState(IDLE);
  const active = useRef(null);

  const stop = useCallback(() => {
    const request = active.current;
    if (!request) return;
    active.current = null;
    clearTimeout(request.timer);
    request.controller.abort();
  }, []);

  useFocusEffect(useCallback(() => {
    setState(IDLE);
    let generation = getSessionSnapshot().generation;
    const unsubscribe = subscribeToSession(() => {
      const nextGeneration = getSessionSnapshot().generation;
      if (generation === nextGeneration) return;
      generation = nextGeneration;
      stop();
      setState(IDLE);
    });
    return () => {
      unsubscribe();
      stop();
      setState(IDLE);
    };
  }, [stop]));

  async function calculate() {
    if (!origin || !destination || active.current) return;

    const controller = new AbortController();
    const request = { controller, timer: null };
    active.current = request;
    setState({ ...IDLE, loading: true });
    request.timer = setTimeout(() => {
      if (active.current !== request) return;
      stop();
      setState({ ...IDLE, error: 'El servicio tardó demasiado. Puedes reintentar.' });
    }, TIMEOUT_MS);

    try {
      const route = await fetchDeliveryRoute(origin, destination, {
        signal: controller.signal,
        isNative: Platform.OS !== 'web',
      });
      if (active.current === request) setState({ ...IDLE, route });
    } catch (error) {
      if (active.current === request) setState({ ...IDLE, error: error.message });
    } finally {
      clearTimeout(request.timer);
      if (active.current === request) active.current = null;
    }
  }

  return { ...state, calculate };
}
