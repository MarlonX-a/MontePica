import { useCallback, useEffect, useRef, useState } from "react";
import {
  getFloorTable,
  getPendingCancellations,
  getPendingTransfers,
} from "@/features/waiter/api/floorApi";
import { mapTableDetail } from "@/features/waiter/data/tableDetail";
import {
  isCanceledRequest,
  waiterErrorMessage,
} from "@/features/waiter/data/waiterErrors";
import { FLOOR_UNAVAILABLE } from "@/features/waiter/hooks/useFloor";
import useLivePolling from "@/shared/hooks/useLivePolling";

// A role without access to transfers or cancellation requests simply does not see them.
function settledItems(result) {
  if (result.status === "fulfilled")
    return { items: result.value, failed: false };
  return { items: [], failed: result.reason?.response?.status !== 403 };
}

export default function useTableDetail(tableId) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [extrasError, setExtrasError] = useState("");
  const controller = useRef(null);

  const reload = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    const [table, transfers, cancellations] = await Promise.allSettled([
      getFloorTable(tableId, request.signal),
      getPendingTransfers(request.signal),
      getPendingCancellations(request.signal),
    ]);
    if (request.signal.aborted) return;
    if (table.status === "rejected") {
      if (!isCanceledRequest(table.reason)) {
        setError(
          waiterErrorMessage(table.reason, { notFound: FLOOR_UNAVAILABLE }),
        );
      }
      return;
    }
    const transferResult = settledItems(transfers);
    const cancellationResult = settledItems(cancellations);
    setError("");
    setExtrasError(
      transferResult.failed || cancellationResult.failed
        ? "No se pudieron consultar las transferencias o las cancelaciones pendientes."
        : "",
    );
    setDetail(
      mapTableDetail(table.value, {
        transfers: transferResult.items,
        cancellations: cancellationResult.items,
      }),
    );
  }, [tableId]);

  useEffect(() => () => controller.current?.abort(), []);
  useLivePolling(reload);

  return { detail, error, extrasError, reload };
}
