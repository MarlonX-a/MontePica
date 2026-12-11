import { useCallback, useEffect, useRef, useState } from 'react';
import { getOrderEditorProducts } from '@/features/client/api/catalogApi';
import {
  getMyAccount,
  getMyOrder,
  getMyOrderHistory,
  getOrderError,
} from '@/features/client/api/ordersApi';
import { statusChangeMessage } from '@/features/client/data/orderProgress';
import { withProductNames } from '@/features/client/data/orderTimeline';
import useLivePolling from '@/shared/hooks/useLivePolling';

const BANNER_MS = 6000;
const hasUnnamedItems = (order) =>
  order.items.some((item) => !item.productName);

/**
 * Follows one order live: status, items with names and the history times.
 * A status change seen while the screen is open becomes a short banner.
 */
export default function useOrderTracking(orderId) {
  const [state, setState] = useState({
    order: null,
    account: null,
    events: [],
    error: '',
    errorStatus: null,
  });
  const [banner, setBanner] = useState('');
  const lastStatus = useRef(undefined);
  const catalog = useRef(null);
  const latestAccount = useRef(null);
  const bannerTimer = useRef(null);

  const showBanner = useCallback((message) => {
    clearTimeout(bannerTimer.current);
    setBanner(message);
    bannerTimer.current = setTimeout(() => setBanner(''), BANNER_MS);
  }, []);

  useEffect(() => () => clearTimeout(bannerTimer.current), []);

  const nameItems = useCallback(async (order, account) => {
    const named = withProductNames(order, account, catalog.current ?? []);
    if (!hasUnnamedItems(named) || catalog.current) return named;
    catalog.current = await getOrderEditorProducts().catch(() => []);
    return withProductNames(order, account, catalog.current);
  }, []);

  // Applies a fresh order coming from the poll or from an edit/cancel response.
  const applyOrder = useCallback(
    async (fresh, account) => {
      const message = statusChangeMessage(lastStatus.current, fresh.status);
      lastStatus.current = fresh.status;
      if (message) showBanner(message);
      if (account) latestAccount.current = account;
      const named = await nameItems(fresh, latestAccount.current);
      setState((current) => ({
        ...current,
        order: named,
        account: latestAccount.current,
      }));
    },
    [nameItems, showBanner],
  );

  const refresh = useCallback(async () => {
    if (!orderId) return;
    try {
      const order = await getMyOrder(orderId);
      const [account, history] = await Promise.all([
        order.accountId
          ? getMyAccount(order.accountId).catch(() => null)
          : null,
        getMyOrderHistory(orderId).catch(() => null),
      ]);
      await applyOrder(order, account);
      setState((current) => ({
        ...current,
        events: history?.events ?? current.events,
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
  }, [applyOrder, orderId]);

  useLivePolling(refresh);

  const onOrderUpdated = useCallback(
    (fresh) => {
      void applyOrder(fresh, latestAccount.current);
    },
    [applyOrder],
  );

  return {
    ...state,
    banner,
    dismissBanner: () => setBanner(''),
    refresh,
    onOrderUpdated,
  };
}
