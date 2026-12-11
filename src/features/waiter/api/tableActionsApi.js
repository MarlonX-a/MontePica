import apiClient from '@/shared/api/apiClient';

// Every staff write carries an Idempotency-Key so a retried request is applied once.
async function post(path, body, key) {
  const { data } = await apiClient.post(path, body, {
    headers: { 'Idempotency-Key': key },
  });
  return data;
}

export const approveParticipant = (id, key) =>
  post(`/admin/participants/${id}/approve`, {}, key);

export const rejectParticipant = (id, reason, key) =>
  post(`/admin/participants/${id}/reject`, { reason }, key);

export const transitionOrder = (id, action, body, key) =>
  post(`/admin/orders/${id}/${action}`, body, key);

export async function editStaffOrder(id, body, key) {
  const { data } = await apiClient.put(`/admin/orders/${id}`, body, {
    headers: { 'Idempotency-Key': key },
  });
  return data;
}

export const createTableOrder = (visitId, body, key) =>
  post(`/admin/visits/${visitId}/orders`, body, key);

export const createSettlement = (accountId, key) =>
  post(`/admin/accounts/${accountId}/settlements`, {}, key);

export const collectCashPayment = (settlementId, receivedCents, key) =>
  post(
    `/admin/settlements/${settlementId}/cash-payments`,
    { receivedCents },
    key,
  );

export const confirmTransfer = (paymentId, bankOperationReference, key) =>
  post(`/admin/payments/${paymentId}/confirm`, { bankOperationReference }, key);

export const rejectTransfer = (paymentId, reason, key) =>
  post(`/admin/payments/${paymentId}/reject`, { reason }, key);

export const approveCancellation = (id, key) =>
  post(`/admin/cancellation-requests/${id}/approve`, {}, key);

export const rejectCancellation = (id, reason, key) =>
  post(`/admin/cancellation-requests/${id}/reject`, { reason }, key);

export const closeVisit = (visitId, key) =>
  post(`/admin/visits/${visitId}/close`, {}, key);
