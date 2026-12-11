const REQUEST_LABELS = {
  pending: 'Tu solicitud de cancelación está en revisión.',
  approved: 'El mesero aprobó la cancelación.',
  rejected: 'El mesero rechazó la cancelación.',
  withdrawn: 'Retiraste la solicitud de cancelación.',
};
const NOTES = {
  paymentPending:
    'La transferencia está en revisión. Podrás cancelar según el resultado del pago.',
  staff: 'Para anular este domicilio sin pago, comunícate con el local.',
};

export function orderCancellationAction(order, payments = []) {
  if (order.modality === 'local') {
    if (order.status === 'submitted') return 'cancel';
    if (['preparing', 'ready'].includes(order.status)) return 'request';
    return null;
  }
  if (payments.some((payment) => payment.status === 'pendingVerification'))
    return 'paymentPending';
  if (['preparing', 'ready'].includes(order.status)) return 'request';
  if (order.status !== 'submitted') return null;
  return payments.some((payment) => payment.status === 'confirmed')
    ? 'request'
    : 'staff';
}

function isInsideEditWindow(order, now) {
  if (
    order.modality !== 'local' ||
    order.status !== 'submitted' ||
    !order.canEdit
  )
    return false;
  return !order.editableUntil || new Date(order.editableUntil) > now;
}

function latestRequest(requests) {
  return (
    [...requests].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    )[0] ?? null
  );
}

// One set of actions per order: change while received, ask the waiter once it is being prepared.
export function orderActionSet({
  order,
  requests = [],
  payments = [],
  now = new Date(),
}) {
  const action = orderCancellationAction(order, payments);
  if (NOTES[action]) return { kind: 'none', note: NOTES[action] };
  if (action === 'cancel')
    return { kind: isInsideEditWindow(order, now) ? 'change' : 'cancel' };
  if (action !== 'request') return { kind: 'none' };
  const pending = requests.find((entry) => entry.status === 'pending');
  if (pending) return { kind: 'cancellationPending', request: pending };
  return { kind: 'requestCancellation', lastRequest: latestRequest(requests) };
}

export function cancellationRequestLabel(status) {
  return REQUEST_LABELS[status] ?? REQUEST_LABELS.pending;
}

export function orderOriginLabel(order) {
  return order?.createdByStaff ? 'Agregado por el mesero' : null;
}
