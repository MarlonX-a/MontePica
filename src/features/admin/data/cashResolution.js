import { formatMoney } from "../../../shared/format/formatMoney.js";

// What blocks a cash close is always a table account: orders not yet delivered, or
// consumption not yet collected. These helpers say what resolving each one takes.

const FINISHED = new Set(["delivered", "cancelled"]);

// Remaining transitions to take an order to delivered, as the API accepts them in order.
export function deliveryPath(order) {
  const isDelivery = order.modality === "delivery";
  switch (order.status) {
    case "submitted":
      return [
        "start-preparation",
        "ready",
        ...(isDelivery ? ["dispatch"] : []),
        "deliver",
      ];
    case "preparing":
      return ["ready", ...(isDelivery ? ["dispatch"] : []), "deliver"];
    case "ready":
      return [...(isDelivery ? ["dispatch"] : []), "deliver"];
    case "dispatched":
      return ["deliver"];
    default:
      return [];
  }
}

// An account lists one line per product; the same order appears once per line.
export function openOrderIds(account) {
  const ids = [];
  for (const item of account?.items || []) {
    if (!FINISHED.has(item.orderStatus) && !ids.includes(item.orderId))
      ids.push(item.orderId);
  }
  return ids;
}

export function accountSummary(account) {
  const openOrders = openOrderIds(account).length;
  const pendingCents = Number(account?.pendingCents) || 0;
  const parts = [];
  if (openOrders)
    parts.push(
      `${openOrders} ${openOrders === 1 ? "pedido" : "pedidos"} por entregar`,
    );
  if (pendingCents) parts.push(`${formatMoney(pendingCents)} por cobrar`);
  return { openOrders, pendingCents, text: parts.join(" · ") };
}

export function resolutionTotals(accounts) {
  return accounts.reduce(
    (totals, account) => {
      const summary = accountSummary(account);
      return {
        openOrders: totals.openOrders + summary.openOrders,
        pendingCents: totals.pendingCents + summary.pendingCents,
        accounts: totals.accounts + 1,
      };
    },
    { openOrders: 0, pendingCents: 0, accounts: 0 },
  );
}
