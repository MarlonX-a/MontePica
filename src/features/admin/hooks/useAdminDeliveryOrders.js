import { useCallback, useEffect, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  getAdminOrder,
  getOrderProduct,
  getOrdersApiError,
  listAdminOrders,
  transitionAdminOrder,
} from '@/features/admin/api/ordersAdminApi';

const SIZE = 20;
const pendingByUser = new Map();
export default function useAdminDeliveryOrders({ canRead, canManage, userId }) {
  const [state, setState] = useState({
    status: '',
    page: 1,
    items: [],
    total: 0,
    products: new Map(),
    detail: null,
    loading: true,
    detailLoading: false,
    error: '',
    notice: '',
    busy: false,
    operation: null,
    reason: '',
  });
  const ref = useRef(state);
  ref.current = state;
  const alive = useRef(false);
  const listReq = useRef(null);
  const detailReq = useRef(null);
  const lock = useRef(false);
  const cache = useRef(new Map());
  const set = (x) => setState((s) => ({ ...s, ...x }));
  const load = useCallback(
    async (page = ref.current.page, status = ref.current.status) => {
      listReq.current?.abort();
      const c = new AbortController();
      listReq.current = c;
      set({ loading: true, error: '' });
      try {
        const r = await listAdminOrders(
          { modality: 'delivery', page, limit: SIZE, status },
          c.signal,
        );
        if (!alive.current || c.signal.aborted) return;
        const pages = Math.max(1, Math.ceil(r.total / SIZE));
        if (page > pages) {
          void load(pages, status);
          return;
        }
        set({
          items: r.items || [],
          total: r.total || 0,
          page,
          status,
          loading: false,
        });
      } catch (e) {
        if (!c.signal.aborted && alive.current)
          set({ error: getOrdersApiError(e), loading: false });
      }
    },
    [],
  );
  useEffect(() => {
    alive.current = true;
    if (canRead) void load(1, '');
    return () => {
      alive.current = false;
      listReq.current?.abort();
      detailReq.current?.abort();
    };
  }, [canRead, load]);
  const enrich = useCallback(async (order) => {
    const ids = [
      ...new Set(
        (order.items || [])
          .map((i) => i.productId)
          .filter((id) => !cache.current.has(id)),
      ),
    ];
    await Promise.allSettled(
      ids.map(async (id) => {
        const p = await getOrderProduct(id);
        if (p?.name) cache.current.set(id, p.name);
      }),
    );
    if (alive.current) set({ products: new Map(cache.current) });
  }, []);
  const select = useCallback(
    async (item) => {
      if (lock.current) return;
      const pending = pendingByUser.get(userId);
      if (pending && pending.orderId !== item.id) {
        set({
          notice:
            'Resuelve primero la operación incierta del pedido seleccionado antes de abrir otro.',
        });
        return;
      }
      detailReq.current?.abort();
      const c = new AbortController();
      detailReq.current = c;
      set({ detail: item, detailLoading: true, error: '', notice: '' });
      try {
        const d = await getAdminOrder(item.id, c.signal);
        if (alive.current && !c.signal.aborted) {
          set({
            detail: d,
            detailLoading: false,
            operation: pendingByUser.get(userId) || null,
          });
          void enrich(d);
        }
      } catch (e) {
        if (!c.signal.aborted && alive.current)
          set({ error: getOrdersApiError(e), detailLoading: false });
      }
    },
    [enrich, userId],
  );
  const close = () => {
    if (lock.current) return;
    detailReq.current?.abort();
    set({ detail: null, operation: null, notice: '', error: '' });
  };
  const act = useCallback(
    async (action, retry = false) => {
      const d = ref.current.detail;
      if (!canManage || !d || lock.current) return;
      let op = pendingByUser.get(userId);
      if (op && (op.orderId !== d.id || (!retry && op.action !== action))) {
        set({
          operation: op,
          notice:
            'Resuelve primero la operación pendiente del pedido correspondiente.',
        });
        return;
      }
      if (!op)
        op = {
          orderId: d.id,
          action,
          key: Crypto.randomUUID(),
          initialStatus: d.status,
          initialVersion: d.version,
          body: {
            expectedVersion: d.version,
            ...(action === 'cancel'
              ? { reason: ref.current.reason.trim() }
              : {}),
          },
        };
      if (
        action === 'cancel' &&
        (!op.body.reason || op.body.reason.length > 500)
      ) {
        set({ notice: 'El motivo debe tener entre 1 y 500 caracteres.' });
        return;
      }
      lock.current = true;
      set({ busy: true, notice: '', error: '' });
      try {
        const latest = await getAdminOrder(d.id);
        if (
          latest.status !== op.initialStatus ||
          latest.version !== op.initialVersion
        ) {
          pendingByUser.delete(userId);
          set({
            detail: latest,
            operation: null,
            notice:
              'El pedido cambió. Revisa el estado actual y vuelve a elegir.',
          });
          return;
        }
        const result = await transitionAdminOrder(
          op.orderId,
          op.action,
          op.body,
          op.key,
        );
        pendingByUser.delete(userId);
        set({
          detail: { ...latest, ...result },
          operation: null,
          notice: 'Se guardó el cambio. Actualizando pedidos…',
        });
        await load(ref.current.page, ref.current.status);
        const fresh = await getAdminOrder(d.id);
        if (alive.current)
          set({ detail: fresh, notice: 'Pedido actualizado.' });
      } catch (e) {
        const uncertain =
          !e.response || e.response.status === 408 || e.response.status >= 500;
        if (uncertain) pendingByUser.set(userId, op);
        else pendingByUser.delete(userId);
        set({ operation: uncertain ? op : null, error: getOrdersApiError(e) });
      } finally {
        lock.current = false;
        if (alive.current) set({ busy: false });
      }
    },
    [canManage, load, userId],
  );
  const reconcile = useCallback(async () => {
    const op = ref.current.operation;
    if (!op) return;
    try {
      const d = await getAdminOrder(op.orderId);
      set({ detail: d });
      if (d.status !== op.initialStatus || d.version !== op.initialVersion) {
        pendingByUser.delete(userId);
        set({
          operation: null,
          notice:
            'Estado actual consultado; no se atribuye a la operación incierta.',
        });
      } else
        set({
          notice:
            'El estado y versión siguen iguales; puedes reintentar la misma operación.',
        });
    } catch (e) {
      set({ error: getOrdersApiError(e) });
    }
  }, [userId]);
  return {
    ...state,
    canRead,
    canManage,
    load,
    select,
    close,
    act,
    reconcile,
    setStatus: (status) => {
      if (!lock.current) {
        set({ status, page: 1, detail: null });
        void load(1, status);
      }
    },
    setPage: (page) => {
      if (!lock.current) void load(page);
    },
    refresh: () => void load(ref.current.page, ref.current.status),
    pages: Math.max(1, Math.ceil(state.total / SIZE)),
    setReason: (reason) => set({ reason }),
  };
}
