// Builds the /admin/floor contract from endpoints that already exist, so the waiter can work
// while the floor endpoints are not deployed. Totals and "pidió la cuenta" are unknown here.

const NO_ATTENTION = {
  pendingParticipants: 0,
  pendingOrders: 0,
  billRequested: false,
};

function countBy(items, key) {
  const counts = new Map();
  items.forEach((item) =>
    counts.set(item[key], (counts.get(item[key]) || 0) + 1),
  );
  return counts;
}

export function buildFallbackFloor({
  tables,
  participantsByVisit,
  submittedOrders,
}) {
  const clientOrders = submittedOrders.filter(
    (order) => order.status === 'submitted' && !order.createdByStaff,
  );
  const ordersByVisit = countBy(clientOrders, 'visitId');
  const items = tables
    .filter((table) => table.active !== false)
    .map((table) => {
      const visitId = table.openVisitId ?? null;
      const participants = participantsByVisit.get(visitId) || [];
      const attention = visitId
        ? {
            ...NO_ATTENTION,
            pendingParticipants: participants.filter(
              (participant) => participant.status === 'pending',
            ).length,
            pendingOrders: ordersByVisit.get(visitId) || 0,
          }
        : NO_ATTENTION;
      return {
        tableId: table.id,
        tableCode: table.code,
        status: visitId ? 'occupied' : 'free',
        needsAttention:
          attention.pendingParticipants > 0 || attention.pendingOrders > 0,
        attention,
        visitId,
        openedAt: null,
        totalCents: null,
        pendingCents: null,
      };
    });
  return { items };
}

export function buildFallbackTableDetail({
  table,
  participants,
  orders,
  accounts,
  productNames,
}) {
  const base = { tableId: table.id, tableCode: table.code };
  if (!table.openVisitId) return { ...base, status: 'free', visit: null };

  const participantById = new Map(
    participants.map((participant) => [participant.id, participant]),
  );
  const participantByAccount = new Map(
    participants
      .filter((participant) => participant.account?.id)
      .map((participant) => [participant.account.id, participant]),
  );
  const accountOwner = new Map(
    accounts.map((account) => [
      account.id,
      participantById.get(account.participantId),
    ]),
  );
  const ownerOf = (accountId) =>
    participantByAccount.get(accountId) || accountOwner.get(accountId) || null;

  return {
    ...base,
    status: 'occupied',
    visit: {
      id: table.openVisitId,
      openedAt: null,
      participants: participants.map((participant) => ({
        id: participant.id,
        alias: participant.alias,
        status: participant.status,
        accessMethod: participant.accessMethod,
        requestedAt: participant.requestedAt,
      })),
      orders: orders.map((order) => {
        const owner = ownerOf(order.accountId);
        return {
          ...order,
          participantId: owner?.id ?? null,
          alias: owner?.alias ?? null,
          items: (order.items || []).map((item) => ({
            ...item,
            productName: item.productName || productNames.get(item.productId),
          })),
        };
      }),
      accounts: accounts.map((account) => ({
        id: account.id,
        participantId: account.participantId,
        alias: participantById.get(account.participantId)?.alias ?? null,
        totalCents: account.totalCents,
        paidCents: account.paidCents,
        pendingCents: account.pendingCents,
        billRequestedAt: account.billRequestedAt ?? null,
        status: account.status,
      })),
    },
  };
}
