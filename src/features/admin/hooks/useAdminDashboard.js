import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDashboardApiError,
  getDashboardOrderCount,
} from "@/features/admin/api/dashboardAdminApi";
import {
  getCurrentOperation,
  openOperatingDay,
} from "@/features/admin/api/operationsAdminApi";
import {
  getAdminFloor,
  getAllAdminTables,
} from "@/features/admin/api/tablesAdminApi";
import { mapAdminTable } from "@/features/admin/data/adminTableMapper";
import { ACTIVE_ORDER_STATUSES } from "@/features/admin/data/dashboardMapper";
import {
  mergeFloorIntoTables,
  summarizeFloor,
} from "@/features/admin/data/tableFloorMapper";
import useLivePolling from "@/shared/hooks/useLivePolling";
import { getCurrentUser } from "@/shared/session/sessionStore";

async function loadFloorSummary(signal) {
  const [tables, floor] = await Promise.all([
    getAllAdminTables(signal),
    getAdminFloor(signal),
  ]);
  return summarizeFloor(mergeFloorIntoTables(tables.map(mapAdminTable), floor));
}

async function countActiveOrders(operatingDayId, signal) {
  const counts = await Promise.all(
    ACTIVE_ORDER_STATUSES.map((status) =>
      getDashboardOrderCount({ operatingDayId, status }, signal),
    ),
  );
  return counts.reduce((sum, count) => sum + (count || 0), 0);
}

// Today's essentials, refreshed live: operating day, tables and active orders.
// Money comes from the finance summary hook used by the screen.
export default function useAdminDashboard() {
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const [data, setData] = useState({
    current: null,
    floor: null,
    activeOrders: null,
  });
  const [errors, setErrors] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState(false);
  const [actionError, setActionError] = useState("");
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
      run("current", can("operations.read"), () =>
        getCurrentOperation(request.signal),
      ),
      run("floor", can("tables.read"), () => loadFloorSummary(request.signal)),
    ]);
    const dayId =
      current?.operatingDay?.status === "open" ? current.operatingDay.id : null;
    const activeOrders = await run(
      "orders",
      Boolean(dayId) && can("orders.read"),
      () => countActiveOrders(dayId, request.signal),
    );
    if (request.signal.aborted) return;
    setData({ current, floor, activeOrders });
    setErrors(nextErrors);
    setLoaded(true);
  }, [permissions]);

  useEffect(() => () => controller.current?.abort(), []);
  useLivePolling(load);

  async function openDay() {
    if (opening) return;
    setOpening(true);
    setActionError("");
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
