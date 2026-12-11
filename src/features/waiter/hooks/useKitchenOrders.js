import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLocalOrders } from '@/features/waiter/api/floorApi';
import { groupKitchenOrders } from '@/features/waiter/data/kitchenOrders';
import {
  isCanceledRequest,
  waiterErrorMessage,
} from '@/features/waiter/data/waiterErrors';
import {
  getProductNames,
  resolveVisitNames,
} from '@/features/waiter/hooks/staffDirectory';
import useFloor from '@/features/waiter/hooks/useFloor';
import useLivePolling from '@/shared/hooks/useLivePolling';

const KITCHEN_STATUSES = ['submitted', 'preparing', 'ready'];
const EMPTY_NAMES = {
  productNames: new Map(),
  aliasByAccount: new Map(),
  extraTables: [],
};

export default function useKitchenOrders() {
  const floor = useFloor();
  const floorTables = useRef(floor.tables);
  const [orders, setOrders] = useState(null);
  const [names, setNames] = useState(EMPTY_NAMES);
  const [error, setError] = useState('');

  useEffect(() => {
    floorTables.current = floor.tables;
  }, [floor.tables]);

  const reload = useCallback(async () => {
    let fresh;
    try {
      const pages = await Promise.all(
        KITCHEN_STATUSES.map((status) => getLocalOrders(status)),
      );
      fresh = pages.flat();
      setOrders(fresh);
      setError('');
    } catch (requestError) {
      if (!isCanceledRequest(requestError))
        setError(waiterErrorMessage(requestError));
      return;
    }
    // Lines carry product ids and orders an account id; names come from cached lookups.
    // A failed lookup leaves readable fallbacks ("Producto sin nombre", table only) and retries next poll.
    const [productNames, visitNames] = await Promise.allSettled([
      getProductNames(),
      resolveVisitNames(fresh, floorTables.current),
    ]);
    setNames((current) => ({
      productNames:
        productNames.status === 'fulfilled'
          ? productNames.value
          : current.productNames,
      ...(visitNames.status === 'fulfilled'
        ? visitNames.value
        : {
            aliasByAccount: current.aliasByAccount,
            extraTables: current.extraTables,
          }),
    }));
  }, []);

  useLivePolling(reload);

  const groups = useMemo(
    () =>
      orders
        ? groupKitchenOrders(orders, {
            productNames: names.productNames,
            aliasByAccount: names.aliasByAccount,
            tables: [...floor.tables, ...names.extraTables],
          })
        : null,
    [orders, names, floor.tables],
  );

  return { groups, error, reload };
}
