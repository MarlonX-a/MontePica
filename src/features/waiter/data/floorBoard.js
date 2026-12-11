import { formatMoney } from '../../../shared/format/formatMoney.js';

const STATE_ORDER = { attention: 0, occupied: 1, free: 2 };
const STATE_LABELS = {
  attention: 'Requiere atención',
  occupied: 'Ocupada',
  free: 'Libre',
};
const codeCollator = new Intl.Collator('es', {
  numeric: true,
  sensitivity: 'base',
});

export function attentionReasons(attention) {
  const pendingParticipants = attention?.pendingParticipants || 0;
  const pendingOrders = attention?.pendingOrders || 0;
  const reasons = [];
  if (pendingParticipants > 0)
    reasons.push(`${pendingParticipants} por aprobar`);
  if (pendingOrders === 1) reasons.push('Pedido nuevo');
  if (pendingOrders > 1) reasons.push(`${pendingOrders} pedidos nuevos`);
  if (attention?.billRequested) reasons.push('Pidió la cuenta');
  return reasons;
}

function tableState(item, reasons) {
  // The API flag is the source of truth; the reasons cover a stale or missing flag.
  if (item.needsAttention === true || reasons.length > 0) return 'attention';
  return item.status === 'occupied' ? 'occupied' : 'free';
}

function mapFloorTable(item) {
  const reasons = attentionReasons(item.attention);
  const state = tableState(item, reasons);
  return {
    id: item.tableId,
    code: item.tableCode,
    visitId: item.visitId,
    state,
    stateLabel: STATE_LABELS[state],
    reasons,
    // The fallback board (before /admin/floor exists) does not know totals.
    totalLabel:
      item.status === 'occupied' && Number.isFinite(item.totalCents)
        ? formatMoney(item.totalCents)
        : null,
  };
}

export function mapFloorTables(items) {
  return items
    .map(mapFloorTable)
    .sort(
      (left, right) =>
        STATE_ORDER[left.state] - STATE_ORDER[right.state] ||
        codeCollator.compare(left.code, right.code),
    );
}

export function countTablesNeedingAttention(tables) {
  return tables.filter((table) => table.state === 'attention').length;
}
