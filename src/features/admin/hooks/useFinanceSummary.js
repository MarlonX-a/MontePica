import { useCallback, useEffect, useRef, useState } from "react";
import {
  getFinanceApiError,
  getFinanceSummary,
  isFinanceUnavailable,
} from "@/features/admin/api/financeAdminApi";
import { getPeriodRange } from "@/features/admin/data/financePeriods";
import { mapFinanceSummary } from "@/features/admin/data/financeMapper";
import useLivePolling from "@/shared/hooks/useLivePolling";

// Income, expenses and profit for a period, refreshed live so payments taken by waiters
// show up without reloading.
export default function useFinanceSummary(period, { enabled = true } = {}) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(enabled);
  const request = useRef(null);
  const loadedPeriod = useRef(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    if (!enabled) return;
    started.current = true;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (loadedPeriod.current !== period) setLoading(true);
    try {
      const data = await getFinanceSummary(
        getPeriodRange(period),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      loadedPeriod.current = period;
      setSummary(mapFinanceSummary(data));
      setError("");
      setUnavailable(false);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setUnavailable(isFinanceUnavailable(requestError));
      // Background refreshes keep the last figures of the same period on screen.
      if (loadedPeriod.current !== period) setSummary(null);
      setError(getFinanceApiError(requestError));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [enabled, period]);

  useEffect(() => () => request.current?.abort(), []);
  // Polling covers the first load; a period change must not wait for the next tick.
  useEffect(() => {
    if (started.current) void load();
  }, [load]);
  useLivePolling(load);

  return { summary, error, unavailable, loading, refresh: load };
}
