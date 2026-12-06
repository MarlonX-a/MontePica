const UNKNOWN_STATUS_LABEL = 'En revisión';

const settlementLabels = { pending: 'Pendiente', settled: 'Cobrada', cancelled: 'Anulada' };
const transferLabels = {
  pendingVerification: 'Por verificar',
  confirmed: 'Confirmada',
  rejected: 'Rechazada',
};

const pick = (labels, status) =>
  Object.hasOwn(labels, status) ? labels[status] : UNKNOWN_STATUS_LABEL;

export const settlementStatusLabel = (status) => pick(settlementLabels, status);
export const transferStatusLabel = (status) => pick(transferLabels, status);
