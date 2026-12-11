import apiClient from '@/shared/api/apiClient';

export async function getTables(signal) {
  const { data } = await apiClient.get('/table-access/tables', { signal });
  return data.items || [];
}

export async function resolveTableQr(qrToken, signal) {
  const { data } = await apiClient.post(
    '/table-access/resolve',
    { qrToken },
    { signal },
  );
  return data;
}

// Exactly one of tableId (chosen from the list) or qrToken (scanned) identifies the table.
export async function joinTable({ alias, tableId, qrToken }, key, signal) {
  const body = tableId ? { alias, tableId } : { alias, qrToken };
  const { data } = await apiClient.post('/table-access/join', body, {
    signal,
    headers: { 'Idempotency-Key': key },
  });
  return data;
}

function apiMessage(error) {
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : '';
}

export function getTableAccessError(error) {
  const status = error.response?.status;
  if (!error.response)
    return 'No se pudo conectar. Revisa la conexión e inténtalo de nuevo.';
  if (status === 401) return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (status === 403)
    return 'Necesitas una cuenta de cliente para pedir en mesa.';
  if (status === 404)
    return 'No reconocemos este código. Escanea el QR impreso en tu mesa.';
  if (status === 409)
    return (
      apiMessage(error) ||
      'Esta mesa no está disponible ahora. Pide ayuda al mesero.'
    );
  return (
    apiMessage(error) ||
    'No se pudo completar la solicitud. Inténtalo de nuevo.'
  );
}
