import apiClient from '@/shared/api/apiClient';

export const ORDERS_PAGE_SIZE = 100;

export async function listAdminOrders(
  { operatingDayId, modality, status, page = 1, limit = ORDERS_PAGE_SIZE },
  signal,
) {
  const { data } = await apiClient.get('/admin/orders', {
    params: {
      operatingDayId,
      modality,
      status: status || undefined,
      page,
      limit,
    },
    signal,
  });
  return data;
}

export async function getAdminOrder(id, signal) {
  const { data } = await apiClient.get(`/admin/orders/${id}`, { signal });
  return data;
}

// `action` is one of start-preparation, ready, dispatch, deliver or cancel; every body
// carries the order version the admin saw so a stale tap is rejected by the API.
export async function transitionAdminOrder(id, action, body, idempotencyKey) {
  const { data } = await apiClient.post(`/admin/orders/${id}/${action}`, body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return data;
}

// Public catalog entry; used to name products of orders when the admin catalog page lacks them.
export async function getOrderProduct(id, signal) {
  const { data } = await apiClient.get(`/products/${id}`, { signal });
  return data;
}

export function getOrdersApiError(error) {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (typeof message === 'string') return message;
  if (error?.response?.status === 401)
    return 'Tu sesión expiró. Vuelve a iniciar sesión.';
  if (error?.response?.status === 403)
    return 'Tu cuenta no tiene permiso para esta acción con pedidos.';
  if (!error?.response)
    return 'No se pudo conectar. Revisa la conexión e inténtalo de nuevo.';
  return 'No se pudo completar la operación. Inténtalo de nuevo.';
}

export const isOrderResultUncertain = (error) =>
  !error?.response ||
  error.response.status === 408 ||
  error.response.status >= 500;
