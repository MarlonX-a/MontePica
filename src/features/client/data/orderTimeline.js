const ACTIVE_STATUSES = new Set([
  'submitted',
  'preparing',
  'ready',
  'dispatched',
]);

export const ORDER_TIMELINE_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'En curso' },
  { value: 'delivered', label: 'Entregados' },
  { value: 'unpaid', label: 'Por pagar' },
  { value: 'paid', label: 'Pagados' },
  { value: 'cancelled', label: 'Cancelados' },
];

const FILTER_MATCHERS = {
  all: () => true,
  active: (entry) => ACTIVE_STATUSES.has(entry.order.status),
  delivered: (entry) => entry.order.status === 'delivered',
  unpaid: (entry) => entry.paymentState === 'unpaid',
  paid: (entry) => entry.paymentState === 'paid',
  cancelled: (entry) => entry.order.status === 'cancelled',
};

function paymentStateOf(order, account) {
  if (!account || order.status === 'cancelled') return 'none';
  if (account.pendingCents > 0) return 'unpaid';
  return account.paidCents > 0 ? 'paid' : 'none';
}

// The orders endpoint omits product names; the order's account lists them per order line.
// A cancelled line leaves the account, so the catalog is the fallback.
export function withProductNames(order, account, products = []) {
  const names = new Map(
    (account?.items || [])
      .filter((item) => item.orderId === order.id)
      .map((item) => [item.productId, item.productName]),
  );
  const catalog = new Map(
    products.map((product) => [product.id, product.name]),
  );
  return {
    ...order,
    items: (order.items || []).map((item) => ({
      ...item,
      productName:
        item.productName ||
        names.get(item.productId) ||
        catalog.get(item.productId),
    })),
  };
}

// Payment state belongs to the account, which can group several orders of the same visit.
export function buildOrderTimeline(orders, accounts, payments) {
  const accountsById = new Map(
    accounts.map((account) => [account.id, account]),
  );
  return orders.map((order) => {
    const account = accountsById.get(order.accountId);
    const paymentState = paymentStateOf(order, account);
    return {
      order: withProductNames(order, account),
      account,
      paymentState,
      pendingCents: paymentState === 'unpaid' ? account.pendingCents : 0,
      payments: payments.filter(
        (payment) => payment.accountId === order.accountId,
      ),
    };
  });
}

export function filterOrderTimeline(timeline, filter) {
  const matches = FILTER_MATCHERS[filter] || FILTER_MATCHERS.all;
  return timeline.filter(matches);
}
