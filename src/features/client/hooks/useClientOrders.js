import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDeliveryOrder,
  createVisitOrder,
  getMyOrder,
  getMyOrders,
  getOrderError,
} from '@/features/client/api/ordersApi';
import { mapCartToOrderItems, mapCartToVisitOrder } from '@/features/client/data/orderMapper';
import { getCurrentUser } from '@/shared/session/sessionStore';
import { useCart } from '@/features/client/context/CartContext';

const PAGE_LIMIT = 20;

export default function useClientOrders() {
  const {
    beginOrderSubmission,
    completeOrderSubmission,
    createPendingOrderSubmission,
    getPendingOrderSubmission,
    markOrderSubmissionUncertain,
    pendingSubmissions,
    releaseOrderSubmission,
  } = useCart();
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadErrorStatus, setLoadErrorStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitErrorStatus, setSubmitErrorStatus] = useState(null);
  const [submitErrorService, setSubmitErrorService] = useState(null);
  const [notice, setNotice] = useState('');
  const [modality, setModality] = useState('local');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const mounted = useRef(false);
  const listController = useRef(null);
  const detailController = useRef(null);
  const requestId = useRef(0);
  const writeLock = useRef(false);
  const ordersRef = useRef([]);
  const pageRef = useRef(1);
  const totalRef = useRef(0);

  const loadOrders = useCallback(async (requestedPage = 1, append = false, requestedModality = modality) => {
    if (!mounted.current) return false;

    listController.current?.abort();
    const controller = new AbortController();
    listController.current = controller;
    const currentRequestId = ++requestId.current;

    if (append) {
      setLoadingMore(true);
      setRefreshing(false);
    } else if (ordersRef.current.length) {
      setLoadingMore(false);
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setLoadError('');
    setLoadErrorStatus(null);

    try {
      const result = await getMyOrders(controller.signal, {
        page: requestedPage,
        limit: PAGE_LIMIT,
        modality: requestedModality,
      });
      if (
        !mounted.current ||
        controller.signal.aborted ||
        requestId.current !== currentRequestId
      )
        return false;

      const nextOrders = append
        ? [
            ...ordersRef.current,
            ...result.items.filter(
              (item) =>
                !ordersRef.current.some((order) => order.id === item.id),
            ),
          ]
        : result.items;
      ordersRef.current = nextOrders;
      pageRef.current = result.page;
      totalRef.current = result.total;
      setOrders(nextOrders);
      setTotal(result.total);
      return true;
    } catch (error) {
      if (
        !mounted.current ||
        controller.signal.aborted ||
        requestId.current !== currentRequestId
      )
        return false;

      setLoadError(getOrderError(error));
      setLoadErrorStatus(error.response?.status ?? null);
      return false;
    } finally {
      if (
        mounted.current &&
        requestId.current === currentRequestId &&
        !controller.signal.aborted
      ) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        listController.current = null;
      }
    }
  }, [modality]);

  useEffect(() => {
    mounted.current = true;
    void loadOrders();

    return () => {
      mounted.current = false;
      listController.current?.abort();
      listController.current = null;
    };
  }, [loadOrders]);

  const refresh = useCallback(() => loadOrders(1, false), [loadOrders]);

  const changeModality = useCallback((value) => {
    if (value === modality) return;
    detailController.current?.abort();
    setModality(value);
    ordersRef.current = [];
    totalRef.current = 0;
    setOrders([]);
    setTotal(0);
    setSelectedOrder(null);
  }, [modality]);

  useEffect(() => () => detailController.current?.abort(), []);

  const loadMore = useCallback(() => {
    if (
      loadingMore ||
      loading ||
      refreshing ||
      ordersRef.current.length >= totalRef.current
    )
      return Promise.resolve(false);

    return loadOrders(pageRef.current + 1, true);
  }, [loadOrders, loading, loadingMore, refreshing]);

  const sendSubmission = useCallback(
    async (pending) => {
      if (!pending || writeLock.current) return false;

      const submission = beginOrderSubmission(pending);
      if (!submission) return false;

      writeLock.current = true;
      setSubmitting(true);
      setSubmitError('');
      setSubmitErrorStatus(null);
      setSubmitErrorService(submission.service);
      setNotice('');

      try {
        const order = submission.service === 'delivery'
          ? await createDeliveryOrder(submission.requestId, submission.payload, submission.key)
          : await createVisitOrder(submission.visitId, submission.payload, submission.key);
        completeOrderSubmission(submission);

        if (!mounted.current) return true;

        const submittedModality = submission.service === 'delivery' ? 'delivery' : 'local';
        setModality(submittedModality);
        ordersRef.current = [];
        totalRef.current = 0;
        setOrders([]);
        setTotal(0);

        const alreadyListed = ordersRef.current.some(
          (item) => item.id === order.id,
        );
        const updatedOrders = [
          order,
          ...ordersRef.current.filter((item) => item.id !== order.id),
        ];
        ordersRef.current = updatedOrders;
        if (!alreadyListed) totalRef.current += 1;
        setOrders(updatedOrders);
        setTotal(totalRef.current);
        setNotice('El pedido fue confirmado por el servidor.');

        const refreshed = await loadOrders(1, false, submittedModality);
        if (!refreshed && mounted.current) {
          setNotice(
            'El pedido sí se creó, pero no se pudo actualizar la lista. Puedes reintentar la consulta.',
          );
        }
        return true;
      } catch (error) {
        const status = error.response?.status ?? null;
        const uncertain = !status || status === 408 || status >= 500;

        if (uncertain) {
          markOrderSubmissionUncertain(submission);
        } else {
          releaseOrderSubmission(submission);
        }

        if (mounted.current) {
          setSubmitError(getOrderError(error));
          setSubmitErrorStatus(status);
        }
        return false;
      } finally {
        writeLock.current = false;
        if (mounted.current) setSubmitting(false);
      }
    },
    [beginOrderSubmission, completeOrderSubmission, loadOrders, markOrderSubmissionUncertain, releaseOrderSubmission],
  );

  const submitVisitOrder = useCallback(
    async (cartItems) => {
      if (writeLock.current || getPendingOrderSubmission('dine-in')) return false;

      const result = mapCartToVisitOrder(cartItems);
      if (result.error) {
        setSubmitError(result.error);
        setSubmitErrorStatus(null);
        setSubmitErrorService('dine-in');
        return false;
      }

      const pending = createPendingOrderSubmission(
        'dine-in',
        result.visitId,
        result.payload,
      );
      if (!pending) return false;

      return sendSubmission(pending);
    },
    [createPendingOrderSubmission, getPendingOrderSubmission, sendSubmission],
  );

  const submitDeliveryOrder = useCallback(async (cartItems, requestId, clientId) => {
    if (writeLock.current || getPendingOrderSubmission('delivery')) return false;
    setSubmitErrorService('delivery');
    setSubmitErrorStatus(null);
    const result = mapCartToOrderItems(cartItems);
    if (result.error) { setSubmitError(result.error); return false; }
    if (!cartItems.every((item) => item.service === 'delivery')) { setSubmitError('El carrito debe contener solo productos de domicilio.'); return false; }
    const pending = createPendingOrderSubmission('delivery', null, result.payload, { requestId, clientId });
    return pending ? sendSubmission(pending) : false;
  }, [createPendingOrderSubmission, getPendingOrderSubmission, sendSubmission]);

  const closeOrderDetail = useCallback(() => {
    detailController.current?.abort();
    setSelectedOrder(null);
  }, []);

  const loadOrderDetail = useCallback(async (id) => {
    detailController.current?.abort();
    const controller = new AbortController();
    detailController.current = controller;
    setSelectedOrder(null);
    setLoadError('');
    setLoadErrorStatus(null);
    try {
      const order = await getMyOrder(id, controller.signal);
      if (!controller.signal.aborted) setSelectedOrder(order);
    } catch (error) {
      if (!controller.signal.aborted) {
        setLoadError(getOrderError(error));
        setLoadErrorStatus(error.response?.status ?? null);
      }
    }
  }, []);

  const retrySubmission = useCallback((service) => {
    const pending = getPendingOrderSubmission(service);
    if (pending?.status !== 'uncertain')
      return Promise.resolve(false);
    if (service === 'delivery') {
      const user = getCurrentUser();
      const clientId = user?.clientId || user?.id || user?.userId;
      if (clientId !== pending.clientId) {
        setSubmitError('El pedido pendiente pertenece a otra cuenta. Inicia sesión con esa cuenta para reintentarlo.');
        setSubmitErrorService(service);
        setSubmitErrorStatus(null);
        return Promise.resolve(false);
      }
    }

    return sendSubmission(pending);
  }, [getPendingOrderSubmission, sendSubmission]);

  return {
    orders,
    total,
    loading,
    refreshing,
    loadingMore,
    loadError,
    loadErrorStatus,
    submitting: submitting || Object.values(pendingSubmissions).some((pending) => pending?.status === 'sending'),
    submitError,
    submitErrorStatus,
    submitErrorService,
    notice,
    hasMore: orders.length < total,
    refresh,
    loadMore,
    submitVisitOrder,
    retrySubmission,
    modality,
    changeModality,
    selectedOrder,
    setSelectedOrder,
    loadOrderDetail,
    closeOrderDetail,
    submitDeliveryOrder,
  };
}
