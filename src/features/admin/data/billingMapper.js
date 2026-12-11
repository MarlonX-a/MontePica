import { formatMoney } from '../../../shared/format/formatMoney.js';
import { parseMoneyToCents } from './moneyInput.js';

// "Liquidación" is the API's word for a charge in progress; the screen never shows it.
export const BILLING_TABS = [
  { value: 'due', label: 'Por cobrar' },
  { value: 'paid', label: 'Cobrados' },
  { value: 'cancellations', label: 'Cancelaciones' },
  { value: 'refunds', label: 'Reembolsos' },
];

const finite = (value) => (Number.isFinite(value) ? value : 0);

export function orderLineRows(items, currency = 'USD', nameFor) {
  return (Array.isArray(items) ? items : []).map((item, index) => {
    const quantity = finite(item.quantity);
    const subtotal = finite(item.subtotalCents);
    const unit = Number.isFinite(item.unitPriceCents)
      ? item.unitPriceCents
      : Math.round(subtotal / (quantity || 1));
    return {
      key: item.id ?? `${item.productId ?? 'line'}-${index}`,
      name: item.productName || nameFor?.(item.productId) || 'Producto',
      detail: `${quantity} × ${formatMoney(unit, currency)}`,
      subtotal: formatMoney(subtotal, currency),
      note: typeof item.notes === 'string' ? item.notes.trim() : '',
    };
  });
}

export function accountAmountRows(account) {
  const currency = account.currency || 'USD';
  const row = (label, cents, highlight = false) => ({
    label,
    value: formatMoney(finite(cents), currency),
    highlight,
  });
  const rows = [
    row('Total', account.totalCents),
    row('Pagado', account.paidCents),
    row('Pendiente', account.pendingCents, true),
  ];
  if (account.refundPendingCents > 0)
    rows.push(row('Reembolso pendiente', account.refundPendingCents));
  if (account.refundedCents > 0)
    rows.push(row('Reembolsado', account.refundedCents));
  return rows;
}

export function describePlace(account, lookup = {}) {
  if (account.modality !== 'local') return { title: 'Domicilio', subtitle: '' };
  const code = lookup.tableCodeByVisit?.get(account.visitId);
  const alias = lookup.aliasByParticipant?.get(account.participantId) || '';
  return { title: code ? `Mesa ${code}` : 'Salón', subtitle: alias };
}

export function accountStatus(account) {
  if (account.refundPendingCents > 0)
    return { label: 'Reembolso pendiente', tone: 'danger' };
  if (account.status !== 'open') return { label: 'Cobrada', tone: 'success' };
  if (account.pendingSettlement)
    return { label: 'Cobro en curso', tone: 'info' };
  if (finite(account.pendingCents) > 0)
    return { label: 'Por cobrar', tone: 'warning' };
  return { label: 'Sin consumo', tone: 'neutral' };
}

export function accountPrimaryAction(account, payments = [], permissions = []) {
  const can = (permission) => permissions.includes(permission);
  const currency = account.currency || 'USD';
  if (account.status !== 'open') {
    return finite(account.paidCents) > 0 || payments.length
      ? { kind: 'payments', label: 'Ver pagos' }
      : null;
  }
  const transfer = payments.find(
    (payment) =>
      payment.method === 'transfer' && payment.status === 'pendingVerification',
  );
  if (transfer) {
    return can('payments.verify')
      ? {
          kind: 'verify',
          label: `Verificar transferencia de ${formatMoney(transfer.amountCents, currency)}`,
          paymentId: transfer.id,
        }
      : null;
  }
  // Delivery accounts are paid by transfer and reviewed with the order in Domicilios.
  if (account.modality !== 'local' || !can('payments.collect')) return null;
  // Charging an account without a charge in progress first creates one, which needs settlements.manage.
  if (!account.pendingSettlement && !can('settlements.manage')) return null;
  const pending = account.pendingSettlement
    ? finite(account.pendingSettlement.totalCents)
    : finite(account.pendingCents);
  if (pending === 0)
    return { kind: 'closeZero', label: 'Cerrar cuenta sin cobro' };
  return { kind: 'collect', label: `Cobrar ${formatMoney(pending, currency)}` };
}

export function cashChange(receivedText, totalCents) {
  const receivedCents = parseMoneyToCents(receivedText);
  if (receivedCents === null)
    return {
      receivedCents: null,
      changeCents: null,
      error: 'Ingresa el efectivo recibido.',
    };
  if (receivedCents < totalCents)
    return {
      receivedCents,
      changeCents: null,
      error: 'Recibiste menos que el total.',
    };
  return { receivedCents, changeCents: receivedCents - totalCents, error: '' };
}

const paymentStatuses = {
  confirmed: 'Confirmado',
  pendingVerification: 'Por verificar',
  rejected: 'Rechazado',
};

export function paymentRow(payment) {
  const currency = payment.currency || 'USD';
  let detail = '';
  if (payment.status === 'rejected') detail = payment.rejectionReason || '';
  else if (payment.changeCents > 0)
    detail = `Vuelto ${formatMoney(payment.changeCents, currency)}`;
  return {
    key: payment.id,
    title: payment.method === 'cash' ? 'Efectivo' : 'Transferencia',
    amount: formatMoney(finite(payment.amountCents), currency),
    status: paymentStatuses[payment.status] || payment.status,
    detail,
    createdAt: payment.createdAt,
  };
}

const resolutionStatuses = {
  cancellations: {
    pending: { label: 'Por decidir', tone: 'warning' },
    approved: { label: 'Aprobada', tone: 'success' },
    rejected: { label: 'Rechazada', tone: 'danger' },
    withdrawn: { label: 'Retirada', tone: 'neutral' },
  },
  refunds: {
    pending: { label: 'Por devolver', tone: 'warning' },
    completed: { label: 'Devuelto', tone: 'success' },
  },
};

export function resolutionStatus(section, status) {
  return (
    resolutionStatuses[section]?.[status] ?? { label: status, tone: 'neutral' }
  );
}
