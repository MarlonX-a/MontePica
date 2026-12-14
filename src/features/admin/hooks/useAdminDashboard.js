import { useCallback, useEffect, useRef, useState } from 'react';
import { getAttentionCounts } from '@/features/admin/api/attentionCountsApi';
import { getDashboardApiError } from '@/features/admin/api/dashboardAdminApi';
import {
  getCurrentOperation,
  listOperatingDays,
  openOperatingDay,
} from '@/features/admin/api/operationsAdminApi';
import {
  getAdminFloor,
  getAllAdminTables,
} from '@/features/admin/api/tablesAdminApi';
import { mapAdminTable } from '@/features/admin/data/adminTableMapper';
import {
  mergeFloorIntoTables,
  summarizeFloor,
} from '@/features/admin/data/tableFloorMapper';
import useLivePolling from '@/shared/hooks/useLivePolling';
import { getCurrentUser } from '@/shared/session/sessionStore';

async function loadFloorSummary(signal) {
  const [tables, floor] = await Promise.all([
    getAllAdminTables(signal),
    getAdminFloor(signal),
  ]);
  return summarizeFloor(mergeFloorIntoTables(tables.map(mapAdminTable), floor));
}

// Today's essentials, refreshed live: operating day and what needs the owner's attention.
// Money comes from the finance summary hook used by the screen.
export default function useAdminDashboard() {
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const [data, setData] = useState({
    current: null,
    pendingDay: null,
    floor: null,
    counts: {},
  });
  const [errors, setErrors] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState(false);
  const [actionError, setActionError] = useState('');
  const controller = useRef(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    const nextErrors = {};
    const run = async (key, allowed, task) => {
      if (!allowed) return null;
      try {
        return await task();
      } catch (error) {
        if (!request.signal.aborted)
          nextErrors[key] = getDashboardApiError(error);
        return null;
      }
    };
    const can = (permission) => permissions.includes(permission);
    const [current, floor] = await Promise.all([
      run('current', can('operations.read'), () =>
        getCurrentOperation(request.signal),
      ),
      run('floor', can('tables.read'), () => loadFloorSummary(request.signal)),
    ]);
    // Without a day for today, an earlier day may still be open and block the opening.
    const pendingDay =
      current && !current.operatingDay
        ? await run('pendingDay', true, async () => {
            const days = await listOperatingDays(
              { status: 'open', page: 1, limit: 1 },
              request.signal,
            );
            return days.items[0] ?? null;
          })
        : null;
    const dayId =
      current?.operatingDay?.status === 'open' ? current.operatingDay.id : null;
    const counts = await getAttentionCounts(
      permissions,
      { operatingDayId: dayId },
      request.signal,
    );
    if (request.signal.aborted) return;
    setData({
      current,
      pendingDay,
      floor,
      counts: { ...counts, attentionTables: floor?.attention ?? null },
    });
    setErrors(nextErrors);
    setLoaded(true);
  }, [permissions]);

  useEffect(() => () => controller.current?.abort(), []);
  useLivePolling(load);

  async function openDay() {
    if (opening) return;
    setOpening(true);
    setActionError('');
    try {
      await openOperatingDay();
      await load();
    } catch (error) {
      setActionError(getDashboardApiError(error));
    } finally {
      setOpening(false);
    }
  }

  return { data, errors, loaded, permissions, opening, actionError, openDay };
}
