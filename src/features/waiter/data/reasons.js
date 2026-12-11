const MAX_REASON_LENGTH = 500;

// One tap covers the usual cases; the text field stays for anything else.
export const QUICK_REASONS = {
  participant: ['No está en la mesa', 'Solicitud repetida'],
  order: ['El cliente ya no lo quiere', 'Producto agotado'],
  transfer: ['No llegó la transferencia', 'El monto no coincide'],
  cancellation: ['Ya se está preparando', 'Ya fue entregado'],
};

export function validReason(text) {
  const reason = (text || '').trim();
  return reason && reason.length <= MAX_REASON_LENGTH ? reason : null;
}
