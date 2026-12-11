export const SUBMIT_ACTION_LABELS = {
  retry: 'Reintentar',
  login: 'Volver a iniciar sesión',
  dismiss: 'Entendido',
};

export const UNCERTAIN_SUBMIT_MESSAGE =
  'No pudimos confirmar si tu pedido llegó. Revisa tu conexión y reintenta: no se duplicará.';
const TRANSFERS_DISABLED = 'Las transferencias están deshabilitadas.';

function apiMessage(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message.trim() : '';
}

const definitive = (message, action = 'dismiss') => ({
  uncertain: false,
  action,
  message,
});

// A 4xx means the API rejected the order, so nothing was created and retrying with the same
// key cannot help. Only a lost response (network) or an unexplained 5xx may have created it.
export function classifySubmitFailure(error) {
  const status = error?.response?.status;
  const message = apiMessage(error);

  if (!status)
    return {
      uncertain: true,
      action: 'retry',
      message: UNCERTAIN_SUBMIT_MESSAGE,
    };
  if (status === 401)
    return definitive('Tu sesión expiró. Vuelve a iniciar sesión.', 'login');
  if (status === 403) {
    return definitive(
      message ||
        'El mesero aún no confirma que estás en la mesa. Espera su confirmación.',
    );
  }
  if (status < 500)
    return definitive(
      message || 'No se pudo enviar el pedido. Revisa el carrito.',
    );
  // The API answers 503 with a reason when a feature is switched off: that is a decision, not a crash.
  if (message === TRANSFERS_DISABLED) {
    return definitive(
      'Por ahora los pedidos a domicilio no están disponibles porque no se reciben transferencias.',
    );
  }
  if (status === 503 && message) return definitive(message);
  return {
    uncertain: true,
    action: 'retry',
    message: UNCERTAIN_SUBMIT_MESSAGE,
  };
}
