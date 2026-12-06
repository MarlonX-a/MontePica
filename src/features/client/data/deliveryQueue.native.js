import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { createDeliveryRequest, getDeliveryApiError, isDeliveryResultUncertain } from '@/features/client/api/deliveryApi';
import { readOperation, removeOperation, saveOperation } from '@/features/client/data/deliveryQueueDatabase';
import { notifyDeliveryRequestCreated } from '@/features/client/data/deliveryNotifications';
import { getSessionSnapshot } from '@/shared/session/sessionStore';

export const offlineDeliveryEnabled = true;
const empty = { ready: false, busy: false, sending: false, operation: null, confirmed: null, error: '' };
const snapshots = new Map();
const locks = new Map();
const listeners = new Set();

export const getQueueSnapshot = (accountId) => snapshots.get(accountId) ?? empty;
export function subscribeToQueue(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(accountId, changes) {
  snapshots.set(accountId, { ...getQueueSnapshot(accountId), ...changes });
  listeners.forEach((listener) => listener());
}

function isCurrent({ accountId, generation, signal }) {
  const { session, generation: currentGeneration, closing } = getSessionSnapshot();
  return !signal?.aborted && !closing && generation === currentGeneration
    && session?.user?.id === accountId && session.user.role?.code === 'client';
}

function runExclusive(context, action, failureMessage, coalesce = false) {
  const { accountId, generation } = context;
  const previous = locks.get(accountId);
  if (coalesce && previous?.sync && previous.generation === generation && !previous.signal?.aborted) return previous.promise;
  const lock = { generation, sync: coalesce, signal: context.signal };
  lock.promise = Promise.resolve(previous?.promise).then(async () => {
    if (!isCurrent(context)) return false;
    publish(accountId, { busy: true, error: '' });
    try {
      return await action(accountId);
    } catch {
      if (isCurrent(context)) publish(accountId, { error: failureMessage });
      return false;
    } finally {
      publish(accountId, { busy: false, sending: false });
    }
  }).finally(() => {
    if (locks.get(accountId) === lock) locks.delete(accountId);
  });
  locks.set(accountId, lock);
  return lock.promise;
}

export function enqueueDelivery(context, operation, replacesKey) {
  return runExclusive(context, async (accountId) => {
    const existing = await readOperation(accountId);
    if (!isCurrent(context)) return false;
    const canReplace = existing?.status === 'review' && existing.key === replacesKey;
    if ((existing && !canReplace) || (!existing && replacesKey)) {
      publish(accountId, { ready: true, operation: existing, error: 'Revisa la solicitud guardada antes de continuar.' });
      return false;
    }
    const pending = { ...operation, status: 'queued', message: '' };
    await saveOperation(accountId, pending);
    publish(accountId, { ready: true, operation: pending, confirmed: null });
    return true;
  }, 'No se pudo guardar la solicitud en el dispositivo. Tus datos siguen en el formulario.');
}

export function discardDelivery(context, key) {
  return runExclusive(context, async (accountId) => {
    const operation = await readOperation(accountId);
    if (!isCurrent(context) || operation?.key !== key || !['queued', 'review'].includes(operation.status)) return false;
    await removeOperation(accountId, key);
    publish(accountId, { ready: true, operation: null });
    return true;
  }, 'No se pudo descartar la solicitud guardada.');
}

export const canReachDeliveryServer = ({ isConnected, isInternetReachable }) =>
  isConnected === true && isInternetReachable !== false;

async function recordFailure(accountId, operation, error) {
  const status = error.response?.status;
  const message = getDeliveryApiError(error);
  if (status === 401 || status === 429 || isDeliveryResultUncertain(error)) {
    publish(accountId, { operation: { ...operation, message } });
    return;
  }
  const keyConflict = status === 409 && message.includes('Idempotency-Key');
  const rejected = { ...operation, status: keyConflict ? 'blocked' : 'review', message };
  await saveOperation(accountId, rejected);
  publish(accountId, { operation: rejected });
}

export function syncDelivery(context, signal) {
  context = { ...context, signal };
  return runExclusive(context, async (accountId) => {
    const operation = await readOperation(accountId);
    publish(accountId, { ready: true, operation });
    if (!operation || !['queued', 'attempted'].includes(operation.status)) return;
    if (AppState.currentState !== 'active' || !canReachDeliveryServer(await NetInfo.fetch()) || !isCurrent(context)) return;

    // A process restart after this write must replay the same key and body.
    const attempted = { ...operation, status: 'attempted', message: '' };
    await saveOperation(accountId, attempted);
    publish(accountId, { operation: attempted });
    if (!isCurrent(context) || AppState.currentState !== 'active') return;

    publish(accountId, { sending: true });
    let created;
    try {
      created = await createDeliveryRequest(attempted.body, attempted.key, context);
    } catch (error) {
      if (isCurrent(context)) await recordFailure(accountId, attempted, error);
      return;
    }
    publish(accountId, { confirmed: created });
    void notifyDeliveryRequestCreated(created.id, context.generation).catch(() => {});
    try {
      await removeOperation(accountId, attempted.key);
      publish(accountId, { operation: null });
    } catch {
      publish(accountId, { error: 'El servidor registró la solicitud. Reintenta para limpiar la copia pendiente.' });
    }
  }, 'No se pudo consultar o actualizar la cola guardada en el dispositivo.', true);
}
