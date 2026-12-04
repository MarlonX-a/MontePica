import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as Crypto from 'expo-crypto';
import { getCurrentUser, getSessionSnapshot } from '@/shared/session/sessionStore';
import { createDeliveryRequest, getDeliveryApiError, getDeliverySettings, getMyDeliveryRequest, getMyDeliveryRequests, isDeliveryResultUncertain } from '@/features/client/api/deliveryApi';
import { clearPendingDeliveryRequest, getPendingDeliveryRequest, setPendingDeliveryRequest } from '@/features/client/data/deliveryRequestStore';
import { notifyDeliveryRequestCreated } from '@/features/client/data/deliveryNotifications';
import { discardDelivery, enqueueDelivery, getQueueSnapshot, offlineDeliveryEnabled, subscribeToQueue, syncDelivery } from '@/features/client/data/deliveryQueue';
import { readDeliverySettingsCache, saveDeliverySettingsCache } from '@/features/client/data/deliveryQueueDatabase';

const initialForm = { recipientName: '', phone: '', address: '', references: '' };
const clientIdFor = (user) => user?.clientId || user?.id || user?.userId;

export default function useDeliveryRequests(noticeId) {
  const user = getCurrentUser();
  const clientId = clientIdFor(user);
  const accountId = user?.id;
  const queue = useSyncExternalStore(subscribeToQueue, () => getQueueSnapshot(accountId));
  const [settings, setSettings] = useState(null);
  const [usingCachedSettings, setUsingCachedSettings] = useState(false);
  const [reviewKey, setReviewKey] = useState(null);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ ...initialForm, recipientName: user?.name || '', phone: user?.phone || '' });
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(Boolean(clientId && getPendingDeliveryRequest(clientId)));
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const controller = useRef(null);
  const mounted = useRef(false);
  const submitLock = useRef(false);

  const load = useCallback(async (requestedPage = 1, refresh = false) => {
    controller.current?.abort();
    const request = new AbortController(); controller.current = request;
    setLoading(!refresh); setRefreshing(refresh); setError('');
    const generation = getSessionSnapshot().generation;
    const [configResult, listResult] = await Promise.allSettled([
      getDeliverySettings(request.signal), getMyDeliveryRequests({ page: requestedPage, limit: 20, signal: request.signal }),
    ]);
    const isCurrent = () => mounted.current && !request.signal.aborted && generation === getSessionSnapshot().generation;
    if (!isCurrent()) return;
    if (configResult.status === 'fulfilled') {
      setSettings(configResult.value);
      setUsingCachedSettings(false);
      void saveDeliverySettingsCache(configResult.value).catch(() => {});
    } else if (offlineDeliveryEnabled && !configResult.reason.response) {
      const cached = await readDeliverySettingsCache().catch(() => null);
      if (!isCurrent()) return;
      setSettings(cached);
      setUsingCachedSettings(Boolean(cached));
      if (!cached) setError('Conéctate a internet para consultar la cobertura por primera vez.');
    } else {
      setSettings(null);
      setUsingCachedSettings(false);
      setError(getDeliveryApiError(configResult.reason));
    }
    if (listResult.status === 'fulfilled') { setItems(listResult.value.items || []); setPage(requestedPage); setTotal(listResult.value.total || 0); }
    else setError((current) => current || getDeliveryApiError(listResult.reason));
    setLoading(false); setRefreshing(false);
  }, []);

  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; controller.current?.abort(); }; }, [load, noticeId]);

  const confirmed = queue?.confirmed;
  useEffect(() => {
    if (!confirmed) return;
    setItems((current) => [confirmed, ...current.filter((item) => item.id !== confirmed.id)]);
    void load(1, true);
  }, [confirmed, load]);

  function queueContext() {
    return { accountId, generation: getSessionSnapshot().generation };
  }

  async function prepareReview() {
    const operation = queue?.operation;
    if (operation?.status !== 'review') return null;
    const { generation } = queueContext();
    setSubmitting(true);
    setError('');
    try {
      const latestSettings = await getDeliverySettings();
      if (!mounted.current || generation !== getSessionSnapshot().generation) return null;
      setSettings(latestSettings);
      setUsingCachedSettings(false);
      void saveDeliverySettingsCache(latestSettings).catch(() => {});
      if (!latestSettings.enabled) {
        setError('Domicilio está deshabilitado. Tu solicitud sigue guardada para revisión.');
        return null;
      }
      const { recipientName, phone, address, references = '' } = operation.body;
      setForm({ recipientName, phone, address, references });
      setFieldError('');
      setReviewKey(operation.key);
      return operation.body;
    } catch (requestError) {
      if (mounted.current && generation === getSessionSnapshot().generation) setError(getDeliveryApiError(requestError));
      return null;
    } finally {
      if (mounted.current && generation === getSessionSnapshot().generation) setSubmitting(false);
    }
  }

  async function submitOffline(location) {
    if (!accountId || !queue?.ready || queue.busy || submitLock.current || !settings?.enabled) return false;
    if (queue.operation && queue.operation.key !== reviewKey) return false;
    if (reviewKey && usingCachedSettings) {
      setError('Consulta la cobertura en línea antes de volver a confirmar la solicitud.');
      return false;
    }
    const result = validate(location);
    if (typeof result === 'string') { setFieldError(result); return false; }
    const context = queueContext();
    submitLock.current = true;
    setSubmitting(true);
    setFieldError('');
    try {
      const saved = await enqueueDelivery(context, { body: result, key: Crypto.randomUUID() }, reviewKey);
      if (!saved || context.generation !== getSessionSnapshot().generation) return false;
      setReviewKey(null);
      void syncDelivery(context);
      return true;
    } finally {
      submitLock.current = false;
      if (mounted.current && context.generation === getSessionSnapshot().generation) setSubmitting(false);
    }
  }

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const validate = (location) => {
    const body = { configurationVersion: settings.version, recipientName: form.recipientName.trim(), phone: form.phone.trim(), address: form.address.trim() };
    const references = form.references.trim(); if (references) body.references = references;
    if (location) {
      const { latitude, longitude } = location;
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) return 'La ubicación adjunta no es válida. Actualízala o quítala antes de continuar.';
      body.latitude = latitude;
      body.longitude = longitude;
    }
    if (!body.recipientName || body.recipientName.length > 160) return 'El nombre debe tener entre 1 y 160 caracteres.';
    if (!body.phone || body.phone.length > 20) return 'El teléfono debe tener entre 1 y 20 caracteres.';
    if (!body.address || body.address.length > 500) return 'La dirección debe tener entre 1 y 500 caracteres.';
    if (references.length > 500) return 'Las referencias no pueden superar 500 caracteres.';
    return body;
  };

  const submit = useCallback(async (retry = false, location = null) => {
    if (!clientId || submitting) return;
    let operation = getPendingDeliveryRequest(clientId);
    if (!retry && operation) { setUncertain(true); return; }
    if (!operation) {
      if (!settings?.enabled) { setError('El servicio a domicilio no está disponible actualmente.'); return; }
      const result = validate(location); if (typeof result === 'string') { setFieldError(result); return false; }
      operation = { body: result, key: Crypto.randomUUID() };
      setPendingDeliveryRequest(clientId, operation);
    }
    const { generation } = getSessionSnapshot();
    setSubmitting(true); setError(''); setFieldError('');
    try {
      const created = await createDeliveryRequest(operation.body, operation.key, { generation });
      void notifyDeliveryRequestCreated(created.id, generation).catch(() => {});
      clearPendingDeliveryRequest(clientId); setUncertain(false); setItems((current) => [created, ...current]); setTotal((value) => value + 1);
      await load(1, true);
      return true;
    } catch (requestError) {
      if (isDeliveryResultUncertain(requestError)) setUncertain(true);
      else { clearPendingDeliveryRequest(clientId); setUncertain(false); }
      setError(getDeliveryApiError(requestError));
      return false;
    } finally { setSubmitting(false); }
  }, [clientId, form, settings, submitting, load]);

  const refreshRequest = useCallback(async (id) => {
    try { const updated = await getMyDeliveryRequest(id); setItems((current) => current.map((item) => item.id === id ? updated : item)); return updated; }
    catch (requestError) { setError(getDeliveryApiError(requestError)); return null; }
  }, []);

  return {
    settings, usingCachedSettings, items, form, update, error, fieldError, loading, submitting, uncertain,
    page, total, refreshing, load, submit, refreshRequest, clientId, queue, reviewKey, prepareReview, submitOffline,
    retryQueue: () => syncDelivery(queueContext()),
    discardQueue: async (key) => {
      if (await discardDelivery(queueContext(), key)) setReviewKey(null);
    },
  };
}
