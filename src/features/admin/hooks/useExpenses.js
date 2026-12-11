import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getFinanceApiError,
  isFinanceUnavailable,
  listExpenses,
} from '@/features/admin/api/financeAdminApi';
import { getPeriodRange } from '@/features/admin/data/financePeriods';
import { mapExpense } from '@/features/admin/data/financeMapper';

// Expenses of a period, newest pages appended with "Ver más".
export default function useExpenses(period) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const request = useRef(null);

  const fetchPage = useCallback(
    async (pageNumber) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const { from, to } = getPeriodRange(period);
      try {
        const data = await listExpenses(
          { from, to, page: pageNumber },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const mapped = (data.items || []).map(mapExpense);
        setItems((current) =>
          pageNumber === 1 ? mapped : [...current, ...mapped],
        );
        setTotal(data.total ?? mapped.length);
        setPage(pageNumber);
        setError('');
        setUnavailable(false);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setUnavailable(isFinanceUnavailable(requestError));
        setError(getFinanceApiError(requestError));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [period],
  );

  const reload = useCallback(() => {
    setLoading(true);
    return fetchPage(1);
  }, [fetchPage]);

  useEffect(() => {
    void reload();
    return () => request.current?.abort();
  }, [reload]);

  function loadMore() {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    void fetchPage(page + 1);
  }

  return {
    items,
    total,
    loading,
    loadingMore,
    error,
    unavailable,
    hasMore: items.length < total,
    loadMore,
    reload,
  };
}
