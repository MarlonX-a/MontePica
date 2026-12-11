import { useCallback, useMemo, useRef, useState } from "react";
import {
  getLocalOrders,
  getStaffProducts,
} from "@/features/waiter/api/floorApi";
import { groupKitchenOrders } from "@/features/waiter/data/kitchenOrders";
import {
  isCanceledRequest,
  waiterErrorMessage,
} from "@/features/waiter/data/waiterErrors";
import useFloor from "@/features/waiter/hooks/useFloor";
import useLivePolling from "@/shared/hooks/useLivePolling";

const KITCHEN_STATUSES = ["submitted", "preparing", "ready"];

export default function useKitchenOrders() {
  const floor = useFloor();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [productNames, setProductNames] = useState(new Map());
  const namesLoaded = useRef(false);

  const reload = useCallback(async () => {
    try {
      const pages = await Promise.all(
        KITCHEN_STATUSES.map((status) => getLocalOrders(status)),
      );
      setOrders(pages.flat());
      setError("");
    } catch (requestError) {
      if (!isCanceledRequest(requestError))
        setError(waiterErrorMessage(requestError));
    }
    // Order lines carry only product ids here; names come from the catalog once per visit to the tab.
    if (!namesLoaded.current) {
      try {
        const products = await getStaffProducts();
        setProductNames(
          new Map(products.map((product) => [product.id, product.name])),
        );
        namesLoaded.current = true;
      } catch {
        // Tickets fall back to "Producto sin nombre"; the next poll tries again.
      }
    }
  }, []);

  useLivePolling(reload);

  const groups = useMemo(
    () =>
      orders
        ? groupKitchenOrders(orders, { productNames, tables: floor.tables })
        : null,
    [orders, productNames, floor.tables],
  );

  return { groups, error, reload };
}
