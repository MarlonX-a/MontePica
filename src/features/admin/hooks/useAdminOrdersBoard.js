import { useCallback, useEffect, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { getAdminProducts } from '@/features/admin/api/catalogAdminApi';
import { getCurrentOperation } from '@/features/admin/api/operationsAdminApi';
import {
  getAdminOrder,
  getOrdersApiError,
  isOrderResultUncertain,
  listAdminOrders,
  transitionAdminOrder,
} from '@/features/admin/api/ordersAdminApi';
import { createPlaceLookup } from '@/features/admin/api/placeLookup';
import useLivePolling from '@/shared/hooks/useLivePolling';

const emptyPlaces = {
  tableCodeByVisit: new Map(),
  aliasByParticipant: new Map(),
};

// All orders of the operating day, salón and domicilio, refreshed every 5 seconds.
// Listed orders carry no names: table and alias come from `placeLookup`, the delivery
// address from each delivery order's detail (cached, it never changes) and product names
// from the admin catalog.
// pastDayId shows the orders of an earlier day still open, so its close can be finished.
export default function useAdminOrdersBoard(
  permissions,
  { modality, status, pastDayId },
) {
  const [board, setBoard] = useState({
    orders: [],
    total: 0,
    places: emptyPlaces,
    noDay: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [productNames, setProductNames] = useState(new Map());
  const lookup = useRef(createPlaceLookup(permissions));
  const deliveries = useRef(new Map());
  const request = useRef(null);
  const loadedKey = useRef('');
  const canRead = permissions.includes('orders.read');

  useEffect(() => {
    if (!permissions.includes('catalog.read')) return;
    getAdminProducts()
      .then((products) =>
        setProductNames(
          new Map(products.map((product) => [product.id, product.name])),
        ),
      )
      .catch(() => {
        // Without the catalog, rows say "Producto".
      });
  }, [permissions]);

  const loadDeliveries = useCallback(async (orders, signal) => {
    const missing = orders.filter(
      (order) =>
        order.modality === 'delivery' && !deliveries.current.has(order.id),
    );
    await Promise.all(
      missing.map(async (order) => {
        try {
          const detail = await getAdminOrder(order.id, signal);
          if (detail.delivery)
            deliveries.current.set(order.id, detail.delivery);
        } catch {
          // The row falls back to "Domicilio".
        }
      }),
    );
  }, []);

  const load = useCallback(async () => {
    if (!canRead) {
      setLoading(false);
      setError('Tu cuenta no tiene permiso para ver pedidos.');
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const key = `${modality}:${status}`;
    if (loadedKey.current !== key) setLoading(true);
    try {
      const operatingDayId =
        pastDayId ??
        (await getCurrentOperation(controller.signal))?.operatingDay?.id;
      if (!operatingDayId) {
        if (!controller.signal.aborted)
          setBoard({ orders: [], total: 0, places: emptyPlaces, noDay: true });
        loadedKey.current = key;
        return;
      }
      const page = await listAdminOrders(
        {
          operatingDayId,
          modality: modality === 'all' ? undefined : modality,
          status,
        },
        controller.signal,
      );
      const items = page.items || [];
      const [{ orders, places }] = await Promise.all([
        lookup.current.resolveOrderPlaces(items, controller.signal),
        loadDeliveries(items, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      loadedKey.current = key;
      setBoard({ orders, total: page.total || 0, places, noDay: false });
      setError('');
    } catch (failure) {
      if (!controller.signal.aborted) setError(getOrdersApiError(failure));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [canRead, loadDeliveries, modality, status, pastDayId]);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (loadedKey.current) void load();
  }, [load]);
  useLivePolling(load);

  return {
    ...board,
    loading,
    error,
    reload: load,
    nameFor: (productId) => productNames.get(productId),
    deliveryFor: (orderId) => deliveries.current.get(orderId),
  };
}

// Detail of one order with its single next step. Uncertain writes keep their key so a
// retry cannot move the order twice.
export function useAdminOrderDetail(orderId, onChanged) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [pending, setPending] = useState(null);
  const lock = useRef(false);

  const load = useCallback(async () => {
    try {
      const fresh = await getAdminOrder(orderId);
      setOrder(fresh);
      return fresh;
    } catch (failure) {
      setMessage({ text: getOrdersApiError(failure), isError: true });
      return null;
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action, extra = {}, retry = null) {
    if (lock.current || !order) return;
    const operation = retry ?? {
      action,
      body: { expectedVersion: order.version, ...extra },
      key: randomUUID(),
    };
    lock.current = true;
    setBusy(true);
    setMessage({ text: '', isError: false });
    try {
      const updated = await transitionAdminOrder(
        orderId,
        operation.action,
        operation.body,
        operation.key,
      );
      setPending(null);
      setOrder((current) => ({ ...current, ...updated }));
      setMessage({ text: 'Pedido actualizado.', isError: false });
      onChanged();
    } catch (failure) {
      const uncertain = isOrderResultUncertain(failure);
      setPending(uncertain ? operation : null);
      const hint = uncertain
        ? ' No sabemos si se aplicó: actualiza el pedido o reintenta.'
        : '';
      setMessage({
        text: `${getOrdersApiError(failure)}${hint}`,
        isError: true,
      });
      if (!uncertain) await load();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function refresh() {
    const fresh = await load();
    if (fresh && pending && fresh.version !== pending.body.expectedVersion) {
      setPending(null);
      setMessage({ text: 'El pedido ya cambió de estado.', isError: false });
    }
  }

  return {
    order,
    loading,
    busy,
    message,
    pending,
    advance: (action) => run(action),
    cancel: (reason) => run('cancel', { reason }),
    retry: () => pending && run(pending.action, {}, pending),
    refresh,
  };
}
