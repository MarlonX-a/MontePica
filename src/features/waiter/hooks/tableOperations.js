import { randomUUID } from 'expo-crypto';
import { getStaffAccount, getStaffOrder } from '@/features/waiter/api/floorApi';
import {
  approveCancellation,
  approveParticipant,
  closeVisit,
  collectCashPayment,
  confirmTransfer,
  createSettlement,
  rejectCancellation,
  rejectParticipant,
  rejectTransfer,
  transitionOrder,
} from '@/features/waiter/api/tableActionsApi';
import { cashChange } from '@/features/waiter/data/cashChange';
import { validReason } from '@/features/waiter/data/reasons';
import { ActionBlockedError } from '@/features/waiter/data/waiterErrors';
import { formatMoney } from '@/shared/format/formatMoney';

// Each builder reads fresh data, validates, and returns { send, success }.
// `send` captures its Idempotency-Keys, so retrying it after an uncertain result is safe.

const MAX_REFERENCE_LENGTH = 120;

function requireReason(text) {
  const reason = validReason(text);
  if (!reason)
    throw new ActionBlockedError('Escribe un motivo de hasta 500 caracteres.');
  return reason;
}

async function freshOrderVersion(order, expectedStatus = order.status) {
  const fresh = await getStaffOrder(order.id);
  if (fresh.status !== expectedStatus) {
    throw new ActionBlockedError(
      'El pedido ya cambió de estado. Revisa la mesa actualizada.',
    );
  }
  return fresh.version;
}

export async function approveRequest(request) {
  const key = randomUUID();
  return {
    send: () => approveParticipant(request.id, key),
    success: () => `${request.alias} ya puede pedir.`,
  };
}

export async function rejectRequest(request, text) {
  const reason = requireReason(text);
  const key = randomUUID();
  return {
    send: () => rejectParticipant(request.id, reason, key),
    success: () => 'Solicitud rechazada.',
  };
}

export async function advanceOrder(order) {
  const { next } = order;
  if (!next)
    throw new ActionBlockedError('Este pedido ya no tiene un siguiente paso.');
  const body = { expectedVersion: await freshOrderVersion(order) };
  const key = randomUUID();
  return {
    send: () => transitionOrder(order.id, next.action, body, key),
    success: () => next.success,
  };
}

export async function cancelOrder(order, text) {
  const reason = requireReason(text);
  const body = {
    expectedVersion: await freshOrderVersion(order, 'submitted'),
    reason,
  };
  const key = randomUUID();
  return {
    send: () => transitionOrder(order.id, 'cancel', body, key),
    success: () => 'Pedido cancelado.',
  };
}

export async function collectCash(account, receivedCents) {
  const fresh = await getStaffAccount(account.id);
  const settlement = fresh.pendingSettlement;
  const dueCents = settlement?.totalCents ?? fresh.pendingCents;
  if (!(dueCents > 0))
    throw new ActionBlockedError('Esta cuenta ya está pagada.');
  const change = cashChange(dueCents, receivedCents);
  if (!change.isEnough) {
    throw new ActionBlockedError(
      `Faltan ${formatMoney(change.missingCents)} para cubrir la cuenta.`,
    );
  }
  const settlementKey = randomUUID();
  const paymentKey = randomUUID();
  return {
    // The settlement freezes the amount to charge; it is created only when none is pending.
    send: async () => {
      const settlementId =
        settlement?.id ??
        (await createSettlement(account.id, settlementKey)).id;
      return collectCashPayment(settlementId, receivedCents, paymentKey);
    },
    success: (result) => {
      const changeCents = result?.payment?.changeCents ?? change.changeCents;
      return changeCents > 0
        ? `Cobro registrado. Entrega ${formatMoney(changeCents)} de cambio.`
        : 'Cobro registrado. No hay cambio.';
    },
  };
}

export async function verifyTransfer(transfer, referenceText) {
  const reference = (referenceText || '').trim();
  if (!reference || reference.length > MAX_REFERENCE_LENGTH) {
    throw new ActionBlockedError('Escribe el número de comprobante del banco.');
  }
  const key = randomUUID();
  return {
    send: () => confirmTransfer(transfer.id, reference, key),
    success: () => 'Transferencia confirmada.',
  };
}

export async function declineTransfer(transfer, text) {
  const reason = requireReason(text);
  const key = randomUUID();
  return {
    send: () => rejectTransfer(transfer.id, reason, key),
    success: () => 'Transferencia rechazada. El cliente debe pagar de nuevo.',
  };
}

export async function acceptCancellation(order) {
  const key = randomUUID();
  return {
    send: () => approveCancellation(order.cancellation.id, key),
    success: () => 'Cancelación aprobada.',
  };
}

export async function declineCancellation(order, text) {
  const reason = requireReason(text);
  const key = randomUUID();
  return {
    send: () => rejectCancellation(order.cancellation.id, reason, key),
    success: () => 'Cancelación rechazada. El pedido sigue en curso.',
  };
}

export async function closeTable(visitId) {
  const key = randomUUID();
  return {
    send: () => closeVisit(visitId, key),
    success: () => 'Mesa cerrada. Ya está libre.',
  };
}
