import apiClient from '@/shared/api/apiClient';

export async function getMyParticipations(signal, page = 1) {
  const { data } = await apiClient.get('/me/participants', {
    params: { page, limit: 100 },
    signal,
  });
  return data;
}

export async function getMyParticipation(id, signal) {
  const { data } = await apiClient.get(`/me/participants/${id}`, { signal });
  return data;
}

export async function leaveMyParticipation(id, key) {
  const { data } = await apiClient.post(
    `/me/participants/${id}/leave`,
    {},
    { headers: { 'Idempotency-Key': key } },
  );
  return data;
}

export function getParticipationError(error) {
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (message) return message;
  if (!error.response)
    return 'No se pudo conectar. Revisa la conexión e inténtalo de nuevo.';
  return 'No se pudo consultar tu mesa. Inténtalo de nuevo.';
}
