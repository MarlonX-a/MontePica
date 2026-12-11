import { formatDateTime } from '../../../shared/format/formatDateTime.js';
import { formatMoney } from '../../../shared/format/formatMoney.js';
import { nextOrderAction, orderStatusLabel } from './orderFlow.js';

const UNNAMED_CLIENT = 'Cliente sin nombre';
const UNNAMED_PRODUCT = 'Producto sin nombre';
const IN_PROGRESS = new Set(['preparing', 'ready']);
const aliasCollator = new Intl.Collator('es', { sensitivity: 'base' });

function readableAlias(alias) {
  return alias?.trim() || UNNAMED_CLIENT;
}

function byTime(field) {
  return (left, right) => (left[field] || '').localeCompare(right[field] || '');
}

function mapRequest(participant) {
  return {
    id: participant.id,
    alias: readableAlias(participant.alias),
    isManual: participant.accessMethod === 'manual',
    requestedLabel: participant.requestedAt
      ? formatDateTime(participant.requestedAt)
      : null,
  };
}

// Shared by the table detail and the comandas list, so both show the same ticket.
export function mapStaffOrder(
  order,
  { participantAliases = new Map(), cancellationsByOrder = new Map() } = {},
) {
  const createdByStaff = order.createdByStaff === true;
  const cancellation = cancellationsByOrder.get(order.id);
  return {
    id: order.id,
    status: order.status,
    statusLabel: orderStatusLabel(order.status),
    submittedAt: order.submittedAt,
    timeLabel: formatDateTime(order.submittedAt),
    orderedBy: readableAlias(
      order.alias || participantAliases.get(order.participantId),
    ),
    createdByStaff,
    canEdit: order.status === 'submitted',
    notes: order.notes?.trim() || '',
    totalLabel: formatMoney(order.totalCents, order.currency),
    next: nextOrderAction(order.status, { createdByStaff }),
    cancellation: cancellation
      ? { id: cancellation.id, reason: cancellation.reason }
      : null,
    items: (order.items || []).map((item) => ({
      id: item.id,
      name: item.productName || UNNAMED_PRODUCT,
      quantity: item.quantity,
      notes: item.notes?.trim() || '',
      subtotalLabel: formatMoney(item.subtotalCents, order.currency),
    })),
  };
}

function mapAccount(account) {
  return {
    id: account.id,
    participantId: account.participantId,
    alias: readableAlias(account.alias),
    pendingCents: account.pendingCents,
    totalLabel: formatMoney(account.totalCents),
    paidLabel: formatMoney(account.paidCents),
    pendingLabel: formatMoney(account.pendingCents),
    billRequested: Boolean(account.billRequestedAt),
    isPaid: account.pendingCents <= 0,
  };
}

function sortAccounts(left, right) {
  return (
    Number(right.billRequested) - Number(left.billRequested) ||
    aliasCollator.compare(left.alias, right.alias)
  );
}

function mapTransfers(transfers, accounts) {
  const aliasByAccount = new Map(
    accounts.map((account) => [account.id, account.alias]),
  );
  return transfers
    .filter((transfer) => aliasByAccount.has(transfer.accountId))
    .map((transfer) => ({
      id: transfer.id,
      accountId: transfer.accountId,
      alias: aliasByAccount.get(transfer.accountId),
      amountLabel: formatMoney(transfer.amountCents, transfer.currency),
    }));
}

const EMPTY_TABLE = {
  requests: [],
  newOrders: [],
  activeOrders: [],
  accounts: [],
  transfers: [],
  approvedParticipants: [],
  canClose: false,
};

export function mapTableDetail(
  detail,
  { transfers = [], cancellations = [] } = {},
) {
  const base = { tableId: detail.tableId, tableCode: detail.tableCode };
  const { visit } = detail;
  if (!visit) return { ...base, isFree: true, visitId: null, ...EMPTY_TABLE };

  const participants = visit.participants || [];
  const participantAliases = new Map(
    participants.map((participant) => [participant.id, participant.alias]),
  );
  const cancellationsByOrder = new Map(
    cancellations
      .filter((request) => request.status === 'pending')
      .map((request) => [request.orderId, request]),
  );
  const orders = [...(visit.orders || [])]
    .sort(byTime('submittedAt'))
    .map((order) =>
      mapStaffOrder(order, { participantAliases, cancellationsByOrder }),
    );
  // A received order from a client waits for the waiter; one the waiter created is already confirmed.
  const newOrders = orders.filter(
    (order) => order.status === 'submitted' && !order.createdByStaff,
  );
  const activeOrders = orders.filter(
    (order) =>
      IN_PROGRESS.has(order.status) ||
      (order.status === 'submitted' && order.createdByStaff),
  );
  const requests = participants
    .filter((participant) => participant.status === 'pending')
    .sort(byTime('requestedAt'))
    .map(mapRequest);
  const accounts = (visit.accounts || []).map(mapAccount).sort(sortAccounts);
  const tableTransfers = mapTransfers(transfers, accounts);

  return {
    ...base,
    isFree: false,
    visitId: visit.id,
    requests,
    newOrders,
    activeOrders,
    accounts,
    transfers: tableTransfers,
    approvedParticipants: participants
      .filter((participant) => participant.status === 'approved')
      .map((participant) => ({
        id: participant.id,
        alias: readableAlias(participant.alias),
      })),
    canClose:
      !requests.length &&
      !newOrders.length &&
      !activeOrders.length &&
      !tableTransfers.length &&
      accounts.every((account) => account.isPaid),
  };
}
