import { useCallback, useEffect, useRef, useState } from "react";
import { randomUUID } from "expo-crypto";
import {
  cancelAdminSettlement,
  collectCashPayment,
  completeZeroSettlement,
  createAdminSettlement,
  getAdminAccount,
  getBillingError,
  isBillingResultUncertain,
  listAdminAccounts,
} from "@/features/admin/api/billingAdminApi";
import {
  confirmAdminTransfer,
  getAdminPayments,
  rejectAdminTransfer,
} from "@/features/admin/api/paymentsAdminApi";
import { createPlaceLookup } from "@/features/admin/api/placeLookup";
import useLivePolling from "@/shared/hooks/useLivePolling";

export const BILLING_PAGE_SIZE = 20;
const accountStatusByTab = { due: "open", paid: "closed" };
const emptyLookup = {
  tableCodeByVisit: new Map(),
  aliasByParticipant: new Map(),
};

// Starts the charge when the account has none yet, then runs `finish` on it. Both steps use
// their own Idempotency-Key, kept in the operation so a retry cannot charge twice.
async function withCharge(operation, finish) {
  const account = await getAdminAccount(operation.accountId);
  if (account.status !== "open" || account.modality !== "local") {
    throw Object.assign(
      new Error("La cuenta ya cambió. Revisa su estado actual."),
      { stale: true },
    );
  }
  const charge =
    account.pendingSettlement ??
    (await createAdminSettlement(account.id, operation.keys.start));
  return finish(charge.id);
}

const operations = {
  cash: (op) =>
    withCharge(op, (chargeId) =>
      collectCashPayment(chargeId, op.body.receivedCents, op.keys.finish),
    ),
  zero: (op) =>
    withCharge(op, (chargeId) =>
      completeZeroSettlement(chargeId, op.keys.finish),
    ),
  cancelCharge: (op) =>
    cancelAdminSettlement(op.body.chargeId, op.body.reason, op.keys.finish),
  confirmTransfer: (op) =>
    confirmAdminTransfer(op.body.paymentId, op.body.reference, op.keys.finish),
  rejectTransfer: (op) =>
    rejectAdminTransfer(op.body.paymentId, op.body.reason, op.keys.finish),
};

const successMessages = {
  cash: "Cobro registrado. La cuenta quedó cerrada.",
  zero: "Cuenta cerrada sin cobro.",
  cancelCharge: "Cobro anulado. La cuenta sigue abierta.",
  confirmTransfer: "Transferencia confirmada.",
  rejectTransfer: "Transferencia rechazada.",
};

export default function useAdminBilling(permissions, { active = true } = {}) {
  const canRead = permissions.includes("accounts.read");
  const canReadPayments = permissions.includes("payments.read");
  const [tab, setTab] = useState("due");
  const [page, setPage] = useState(1);
  const [list, setList] = useState({
    items: [],
    total: 0,
    places: emptyLookup,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState(null);
  const [message, setMessage] = useState({ text: "", isError: false });
  const lookup = useRef(createPlaceLookup(permissions));
  const listRequest = useRef(null);
  const detailRequest = useRef(null);
  const lock = useRef(false);
  const loadedKey = useRef("");

  const loadList = useCallback(async () => {
    if (!canRead || !active) {
      setLoading(false);
      return;
    }
    listRequest.current?.abort();
    const controller = new AbortController();
    listRequest.current = controller;
    const key = `${tab}:${page}`;
    if (loadedKey.current !== key) setLoading(true);
    try {
      const result = await listAdminAccounts(
        { page, limit: BILLING_PAGE_SIZE, status: accountStatusByTab[tab] },
        controller.signal,
      );
      const items = result.items || [];
      const places = await lookup.current.resolve(items, controller.signal);
      if (controller.signal.aborted) return;
      loadedKey.current = key;
      setList({ items, total: result.total || 0, places });
      setError("");
    } catch (failure) {
      if (!controller.signal.aborted) setError(getBillingError(failure));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [active, canRead, page, tab]);

  useEffect(() => () => listRequest.current?.abort(), []);
  useEffect(() => {
    if (loadedKey.current) void loadList();
  }, [loadList]);
  useLivePolling(loadList);

  const loadDetail = useCallback(
    async (accountId) => {
      detailRequest.current?.abort();
      const controller = new AbortController();
      detailRequest.current = controller;
      try {
        const [account, payments] = await Promise.all([
          getAdminAccount(accountId, controller.signal),
          canReadPayments
            ? getAdminPayments(
                { accountId, page: 1, limit: 50 },
                controller.signal,
              )
            : null,
        ]);
        if (controller.signal.aborted) return null;
        const loaded = {
          account,
          payments: payments?.items || [],
          loading: false,
        };
        setDetail(loaded);
        return loaded;
      } catch (failure) {
        if (!controller.signal.aborted)
          setDetail(
            (current) =>
              current && {
                ...current,
                loading: false,
                loadError: getBillingError(failure),
              },
          );
        return null;
      }
    },
    [canReadPayments],
  );

  function open(account) {
    if (lock.current) return;
    setMessage({ text: "", isError: false });
    setOperation(null);
    setDetail({ account, payments: [], loading: true });
    void loadDetail(account.id);
  }

  function close() {
    if (lock.current) return;
    detailRequest.current?.abort();
    setDetail(null);
    setOperation(null);
    setMessage({ text: "", isError: false });
  }

  async function run(kind, body, existing) {
    if (lock.current || !detail) return false;
    const op = existing ?? {
      kind,
      accountId: detail.account.id,
      body,
      keys: { start: randomUUID(), finish: randomUUID() },
    };
    lock.current = true;
    setBusy(true);
    setMessage({ text: "", isError: false });
    try {
      await operations[op.kind](op);
      setOperation(null);
      setMessage({ text: successMessages[op.kind], isError: false });
      await Promise.all([loadDetail(op.accountId), loadList()]);
      return true;
    } catch (failure) {
      const uncertain = !failure.stale && isBillingResultUncertain(failure);
      setOperation(uncertain ? op : null);
      const hint = uncertain
        ? " No sabemos si se registró: actualiza la cuenta o reintenta; no se cobrará dos veces."
        : "";
      setMessage({
        text: `${failure.stale ? failure.message : getBillingError(failure)}${hint}`,
        isError: true,
      });
      if (failure.stale) await loadDetail(op.accountId);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function refreshDetail() {
    if (!detail) return;
    const loaded = await loadDetail(detail.account.id);
    // The account moved on (closed or its charge changed): the uncertain write is settled.
    if (loaded && operation && loaded.account.status !== "open") {
      setOperation(null);
      setMessage({ text: "La cuenta ya está cerrada.", isError: false });
    }
  }

  return {
    canRead,
    tab,
    changeTab: (value) => {
      if (lock.current) return;
      setTab(value);
      setPage(1);
    },
    page,
    setPage,
    pageCount: Math.max(1, Math.ceil(list.total / BILLING_PAGE_SIZE)),
    items: list.items,
    places: list.places,
    loading,
    error,
    reload: loadList,
    detail,
    open,
    close,
    busy,
    operation,
    message,
    refreshDetail,
    retry: () => operation && run(operation.kind, operation.body, operation),
    collectCash: (receivedCents) => run("cash", { receivedCents }),
    closeWithoutCharge: () => run("zero", {}),
    cancelCharge: (reason) =>
      run("cancelCharge", {
        chargeId: detail?.account.pendingSettlement?.id,
        reason,
      }),
    confirmTransfer: (paymentId, reference) =>
      run("confirmTransfer", { paymentId, reference }),
    rejectTransfer: (paymentId, reason) =>
      run("rejectTransfer", { paymentId, reason }),
  };
}
