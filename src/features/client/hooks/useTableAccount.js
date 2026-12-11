import { useCallback, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  getMyAccount,
  getMyOrders,
  getMyPayments,
  getOrderError,
  requestAccountBill,
} from '@/features/client/api/ordersApi';
import useLivePolling from '@/shared/hooks/useLivePolling';

const ORDERS_PAGE = { page: 1, limit: 100 };
const BILL_NOT_AVAILABLE =
  'Pedir la cuenta desde la app aún no está disponible. Avísale al mesero.';

function billErrorMessage(error) {
  if (error.response?.status === 404) return BILL_NOT_AVAILABLE;
  return getOrderError(error);
}

// The account of one participation: every order of the visit for this client, live.
export default function useTableAccount(accountId) {
  const [state, setState] = useState({
    account: null,
    orders: [],
    payments: [],
    error: '',
    errorStatus: null,
  });
  const [billState, setBillState] = useState({
    requesting: false,
    billError: '',
  });
  const billKey = useRef(null);

  const refresh = useCallback(async () => {
    if (!accountId) return;
    try {
      const account = await getMyAccount(accountId);
      // Delivery accounts have no visit; their orders are found by modality instead.
      const filter = account.visitId
        ? { visitId: account.visitId }
        : { modality: account.modality };
      const [orders, payments] = await Promise.all([
        getMyOrders(undefined, { ...ORDERS_PAGE, ...filter }).catch(() => null),
        getMyPayments(ORDERS_PAGE).catch(() => null),
      ]);
      setState((current) => ({
        account,
        orders: orders
          ? orders.items.filter((order) => order.accountId === accountId)
          : current.orders,
        payments: payments
          ? payments.items.filter((payment) => payment.accountId === accountId)
          : current.payments,
        error: '',
        errorStatus: null,
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        error: getOrderError(error),
        errorStatus: error.response?.status ?? null,
      }));
    }
  }, [accountId]);

  useLivePolling(refresh);

  const requestBill = useCallback(async () => {
    if (!accountId || billState.requesting) return;
    billKey.current ??= `bill-request-${Crypto.randomUUID()}`;
    setBillState({ requesting: true, billError: '' });
    try {
      const updated = await requestAccountBill(accountId, billKey.current);
      billKey.current = null;
      setState((current) => ({
        ...current,
        account: { ...current.account, ...updated },
      }));
      setBillState({ requesting: false, billError: '' });
    } catch (error) {
      const uncertain = !error.response || error.response.status >= 500;
      if (!uncertain) billKey.current = null;
      setBillState({ requesting: false, billError: billErrorMessage(error) });
    }
  }, [accountId, billState.requesting]);

  return { ...state, ...billState, refresh, requestBill };
}
