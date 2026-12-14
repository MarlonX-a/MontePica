import { useCallback, useEffect, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import {
  collectCashPayment,
  createAdminSettlement,
  getAdminAccount,
  getBillingError,
} from "@/features/admin/api/billingAdminApi";
import {
  getAdminOrder,
  transitionAdminOrder,
} from "@/features/admin/api/ordersAdminApi";
import { createPlaceLookup } from "@/features/admin/api/placeLookup";
import {
  deliveryPath,
  openOrderIds,
} from "@/features/admin/data/cashResolution";

// Cash blockers point at table accounts (unpaid consumption, orders still holding stock).
const ACCOUNT_KINDS = ["unsettledLocalConsumption", "activeOrderReservations"];
const CANCEL_REASON = "Cancelado al cerrar la caja.";

function accountIds(blockers) {
  const ids = [];
  for (const kind of ACCOUNT_KINDS)
    for (const item of blockers?.[kind]?.items || [])
      if (!ids.includes(item.id)) ids.push(item.id);
  return ids;
}

async function advanceToDelivered(orderId) {
  let order = await getAdminOrder(orderId);
  for (const action of deliveryPath(order)) {
    order = {
      ...order,
      ...(await transitionAdminOrder(
        orderId,
        action,
        { expectedVersion: order.version },
        Crypto.randomUUID(),
      )),
    };
  }
}

async function cancelOrder(orderId) {
  const order = await getAdminOrder(orderId);
  await transitionAdminOrder(
    orderId,
    "cancel",
    { expectedVersion: order.version, reason: CANCEL_REASON },
    Crypto.randomUUID(),
  );
}

// Collects in cash exactly what the account owes; a settlement already started is reused.
async function collectInCash(accountId) {
  let account = await getAdminAccount(accountId);
  if (!account.pendingCents) return;
  if (!account.pendingSettlement) {
    await createAdminSettlement(accountId, Crypto.randomUUID());
    account = await getAdminAccount(accountId);
  }
  const settlement = account.pendingSettlement;
  if (settlement)
    await collectCashPayment(
      settlement.id,
      settlement.totalCents,
      Crypto.randomUUID(),
    );
}

// Loads the accounts that block a cash close and resolves them one by one or all at once.
export default function useCashPendingResolver(
  blockers,
  permissions,
  onResolved,
) {
  const [accounts, setAccounts] = useState(null);
  const [places, setPlaces] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const lookup = useRef(createPlaceLookup(permissions));
  const ids = accountIds(blockers).join(",");

  useEffect(() => {
    const controller = new AbortController();
    const list = ids ? ids.split(",") : [];
    Promise.all(list.map((id) => getAdminAccount(id, controller.signal)))
      .then(async (loaded) => {
        const resolved = await lookup.current.resolve(
          loaded,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setAccounts(loaded);
        setPlaces(resolved);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(getBillingError(failure));
      });
    return () => controller.abort();
  }, [ids]);

  const placeOf = useCallback(
    (account) => {
      const table = places?.tableCodeByVisit.get(account.visitId);
      const alias = places?.aliasByParticipant.get(account.participantId);
      return [table ? `Mesa ${table}` : "Mesa", alias]
        .filter(Boolean)
        .join(" · ");
    },
    [places],
  );

  // Every step is idempotent on the API side, so a retry after a failure only does what is left.
  const run = useCallback(
    async (id, task) => {
      if (busyId) return false;
      setBusyId(id);
      setError("");
      try {
        await task();
        return true;
      } catch (failure) {
        setError(getBillingError(failure));
        return false;
      } finally {
        setBusyId(null);
        await onResolved();
      }
    },
    [busyId, onResolved],
  );

  const deliverAndCollect = (account) =>
    run(account.id, async () => {
      for (const orderId of openOrderIds(account))
        await advanceToDelivered(orderId);
      await collectInCash(account.id);
    });

  const cancelOpenOrders = (account) =>
    run(account.id, async () => {
      for (const orderId of openOrderIds(account)) await cancelOrder(orderId);
      await collectInCash(account.id);
    });

  const resolveAll = () =>
    run("all", async () => {
      for (const account of accounts || []) {
        for (const orderId of openOrderIds(account))
          await advanceToDelivered(orderId);
        await collectInCash(account.id);
      }
    });

  return {
    accounts,
    error,
    busyId,
    placeOf,
    deliverAndCollect,
    cancelOpenOrders,
    resolveAll,
  };
}
