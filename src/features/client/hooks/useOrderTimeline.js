import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getMyAccounts, getMyOrders, getMyPayments } from '@/features/client/api/ordersApi';
import { buildOrderTimeline } from '@/features/client/data/orderTimeline';

// The API caps pages at 100 items; the most recent ones are enough for the client's history.
const PAGE = { page: 1, limit: 100 };

function errorMessage(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (message) return message;
  if (!error?.response) return 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.';
  return 'No se pudieron cargar tus pedidos. Inténtalo de nuevo.';
}

export default function useOrderTimeline() {
  const [state, setState] = useState({ timeline: [], total: 0, loading: true, refreshing: false, error: '', errorStatus: null });
  const controller = useRef(null);

  const load = useCallback(async (refreshing) => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setState((current) => ({ ...current, refreshing, error: '', errorStatus: null }));
    try {
      const [orders, accounts, payments] = await Promise.all([
        getMyOrders(request.signal, PAGE),
        getMyAccounts(PAGE, request.signal),
        getMyPayments(PAGE, request.signal),
      ]);
      if (request.signal.aborted) return;
      setState({
        timeline: buildOrderTimeline(orders.items || [], accounts.items || [], payments.items || []),
        total: orders.total || 0,
        loading: false,
        refreshing: false,
        error: '',
        errorStatus: null,
      });
    } catch (error) {
      if (request.signal.aborted) return;
      setState((current) => ({ ...current, loading: false, refreshing: false, error: errorMessage(error), errorStatus: error.response?.status ?? null }));
    }
  }, []);

  // Reload on every visit so payments and status changes made elsewhere show up.
  useFocusEffect(useCallback(() => {
    void load(false);
    return () => controller.current?.abort();
  }, [load]));

  return { ...state, refresh: () => load(true) };
}
