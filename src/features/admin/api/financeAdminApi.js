import apiClient from '@/shared/api/apiClient';

export const EXPENSES_PAGE_SIZE = 20;

export async function getFinanceSummary({ from, to, groupBy }, signal) {
  const { data } = await apiClient.get('/admin/finance/summary', {
    params: { from, to, groupBy },
    signal,
  });
  return data;
}

export async function listExpenses({ from, to, page = 1 }, signal) {
  const { data } = await apiClient.get('/admin/expenses', {
    params: { from, to, page, limit: EXPENSES_PAGE_SIZE },
    signal,
  });
  return data;
}

export async function createExpense(body, idempotencyKey) {
  const { data } = await apiClient.post('/admin/expenses', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return data;
}

export async function voidExpense(id, reason, idempotencyKey) {
  const { data } = await apiClient.post(
    `/admin/expenses/${id}/void`,
    { reason },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return data;
}

// A 404 means the finance module is not deployed yet; screens show it as unavailable.
export function isFinanceUnavailable(error) {
  return error?.response?.status === 404;
}

export function getFinanceApiError(error) {
  if (isFinanceUnavailable(error))
    return 'Finanzas todavía no está disponible.';
  if (error.response?.status === 401)
    return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (error.response?.status === 403)
    return 'Tu cuenta no tiene permiso para ver las finanzas.';
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (typeof message === 'string') return message;
  if (!error.response)
    return 'No se pudo conectar. Revisa la conexión e inténtalo de nuevo.';
  return 'No se pudo completar la operación. Inténtalo de nuevo.';
}

// Without a response, or with a 5xx/408, the server may already have saved the change.
export function isUncertainResult(error) {
  return (
    !error.response ||
    error.response.status === 408 ||
    error.response.status >= 500
  );
}
