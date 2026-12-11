const IN_PROGRESS_STATUSES = new Set(["submitted", "preparing", "ready"]);

function groupByOrder(items) {
  const orders = new Map();
  for (const item of items) {
    const order = orders.get(item.orderId) ?? {
      orderId: item.orderId,
      status: item.orderStatus,
      items: [],
      totalCents: 0,
    };
    orders.set(item.orderId, {
      ...order,
      items: [...order.items, item],
      totalCents: order.totalCents + Number(item.subtotalCents || 0),
    });
  }
  return [...orders.values()];
}

function stageOf(account, hasItems) {
  if (!hasItems) return "empty";
  if (account.pendingCents <= 0) return "paid";
  if (account.pendingSettlement) return "settlementReady";
  return account.billRequestedAt ? "billRequested" : "open";
}

// The API already lists account lines ordered by when each order was sent.
export function summarizeTableAccount(account) {
  const items = account?.items ?? [];
  const orders = groupByOrder(items);
  return {
    orders,
    totalCents: Number(account?.totalCents ?? 0),
    paidCents: Number(account?.paidCents ?? 0),
    pendingCents: Number(account?.pendingCents ?? 0),
    currency: account?.currency ?? "USD",
    stage: stageOf(account ?? {}, items.length > 0),
    hasOrdersInProgress: orders.some((order) =>
      IN_PROGRESS_STATUSES.has(order.status),
    ),
  };
}
