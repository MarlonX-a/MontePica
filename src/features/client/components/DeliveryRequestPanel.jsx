import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { Check } from 'lucide-react-native';
import useDeliveryRequests from '@/features/client/hooks/useDeliveryRequests';
import useDeliveryLocation from '@/features/client/hooks/useDeliveryLocation';
import DeliveryLocationControls from '@/features/client/components/DeliveryLocationControls';
import DeliveryRoutePreview from '@/features/client/components/DeliveryRoutePreview';
import DeliveryNotificationControls from '@/features/client/components/DeliveryNotificationControls';
import DeliveryQueueStatus from '@/features/client/components/DeliveryQueueStatus';
import { getDeliveryCheckout } from '@/features/client/data/deliveryCheckout';
import { logoutUser } from '@/shared/api/apiClient';
import palette from '@/shared/theme/palette.json';
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';

const statusLabels = { pending: 'Pendiente', approved: 'Aprobada', rejected: 'Rechazada', cancelled: 'Cancelada' };

function Field({ label, value, onChangeText, multiline = false }) {
  return <View className="mb-3"><Text className="mb-1 text-xs font-semibold text-mp-ink">{label}</Text><TextInput value={value} onChangeText={onChangeText} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} className={`rounded-xl border border-mp-line bg-white px-3 py-3 text-sm text-mp-forest ${multiline ? 'min-h-20' : ''}`} /></View>;
}

function RequestItem({ item, onRefresh }) {
  return <View className="mt-3 rounded-xl border border-mp-line bg-white p-3"><View className="flex-row justify-between"><Text className="text-xs font-bold text-mp-forest">{statusLabels[item.status] || item.status}</Text><Text className="text-xs font-semibold text-mp-green">{formatMoney(item.shippingFeeCents, item.currency)}</Text></View><Text className="mt-1 text-xs text-mp-muted">{item.address}</Text><Text className="mt-1 text-xs text-mp-muted">{formatDateTime(item.createdAt)}</Text>{item.status === 'rejected' && item.rejectionReason ? <Text className="mt-2 text-xs text-mp-red">Motivo: {item.rejectionReason}</Text> : null}{item.status === 'approved' ? <Text className="mt-2 text-xs text-mp-flag">{item.usableToday ? 'Esta solicitud puede utilizarse hoy.' : 'Aprobada, pero no está disponible para uso hoy.'}</Text> : null}<Pressable accessibilityRole="button" accessibilityLabel="Actualizar estado de la solicitud" onPress={() => onRefresh(item.id)} className="mt-1 min-h-[44px] justify-center self-start"><Text className="text-xs font-bold text-mp-green">Actualizar estado</Text></Pressable></View>;
}

export default function DeliveryRequestPanel({ cartItems = [], ordersState, pendingSubmission, noticeId }) {
  const state = useDeliveryRequests(noticeId);
  const locationState = useDeliveryLocation();
  const [selectedId, setSelectedId] = useState(null);
  const [wantsOtherAddress, setWantsOtherAddress] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const { settings, form, update, error, fieldError, loading, submitting, uncertain, items, page, total } = state;
  const { queue, reviewKey, usingCachedSettings } = state;
  const reviewing = Boolean(reviewKey && queue?.operation?.key === reviewKey);
  const canShowForm = queue ? queue.ready && (!queue.operation || reviewing) : !uncertain;
  const { location, capturing } = locationState;
  const checkout = getDeliveryCheckout(items);
  const selected = items.find((item) => item.id === selectedId) || checkout.approvedRequest;
  const showForm = canShowForm && settings?.enabled && (checkout.shouldAskForAddress || wantsOtherAddress);
  const canOfferOtherAddress = canShowForm && settings?.enabled && !showForm;
  const cartSubtotal = cartItems.reduce((sum, item) => sum + (Number(item.product.priceCents || 0) * item.quantity), 0);
  const createOrder = async () => {
    const latest = await state.refreshRequest(selected.id);
    if (!latest || latest.status !== 'approved' || !latest.usableToday) { setSelectedId(null); return; }
    Alert.alert('Confirmar pedido a domicilio', `Se creará un pedido y una liquidación por aproximadamente ${formatMoney(cartSubtotal + latest.shippingFeeCents, latest.currency)}. Después podrás enviar una imagen JPEG o PNG del comprobante desde el detalle del pedido.`, [{ text: 'Seguir revisando', style: 'cancel' }, { text: 'Crear pedido', onPress: () => void ordersState.submitDeliveryOrder(cartItems, latest.id, state.clientId) }]);
  };
  const submitRequest = async () => {
    if (locationState.capturing) return;
    const submitted = queue ? await state.submitOffline(locationState.location) : await state.submit(false, locationState.location);
    if (!submitted) return;
    locationState.remove();
    setWantsOtherAddress(false);
  };
  const reviewRequest = async () => {
    const body = await state.prepareReview();
    if (body) locationState.restore(body);
  };
  return <View className="mt-5 rounded-2xl bg-mp-sand p-4"><Text className="text-lg font-bold text-mp-forest">Solicitud de domicilio</Text><Text className="mt-1 text-xs leading-5 text-mp-muted">{settings?.coverageDescription || 'Consultando cobertura…'}</Text>{settings ? <Text className="mt-2 text-xs font-semibold text-mp-forest">Tarifa: {formatMoney(settings.shippingFeeCents, settings.currency)}</Text> : null}
    {selected && cartItems.length ? <View className="mt-3 rounded-xl border border-mp-line bg-white p-3"><Text className="text-xs font-semibold text-mp-muted">Entregar en</Text><Text className="mt-1 text-sm font-bold text-mp-forest">{selected.address}</Text><Text className="mt-2 text-xs text-mp-muted">Productos: {formatMoney(cartSubtotal, selected.currency)} · Envío: {formatMoney(selected.shippingFeeCents, selected.currency)}</Text><Pressable accessibilityRole="button" accessibilityLabel="Enviar pedido a domicilio" disabled={ordersState.submitting || !!pendingSubmission} onPress={() => void createOrder()} className="mt-3 min-h-[44px] justify-center rounded-xl bg-mp-green px-3"><Text className="text-center text-sm font-bold text-white">{ordersState.submitting ? 'Creando pedido…' : `Enviar pedido a domicilio · ${formatMoney(cartSubtotal + selected.shippingFeeCents, selected.currency)}`}</Text></Pressable></View> : null}
    {!selected && checkout.pendingRequest && !showForm ? <Text className="mt-3 text-xs leading-5 text-mp-forest">Tu dirección está en revisión. Cuando el local la apruebe, podrás enviar tu pedido desde aquí.</Text> : null}
    {canOfferOtherAddress ? <Pressable accessibilityRole="button" accessibilityLabel="Usar otra dirección" onPress={() => setWantsOtherAddress(true)} className="mt-1 min-h-[44px] justify-center self-start"><Text className="text-xs font-bold text-mp-green">Usar otra dirección</Text></Pressable> : null}
    <DeliveryNotificationControls />
    {usingCachedSettings ? <Text className="my-2 text-xs text-mp-muted">Cobertura y tarifa de la última consulta. Se validarán al enviar.</Text> : null}
    {queue ? <DeliveryQueueStatus queue={queue} reviewing={reviewing} submitting={submitting} onRetry={state.retryQueue} onDiscard={state.discardQueue} onReview={reviewRequest} /> : null}
    {error ? <Text accessibilityRole="alert" className="mt-3 text-xs text-mp-red">{error}</Text> : null}
    {error && !uncertain ? <Pressable accessibilityRole="button" accessibilityLabel="Reintentar consulta" onPress={() => void state.load(page, true)} className="mt-1 min-h-[44px] justify-center self-start"><Text className="text-xs font-bold text-mp-green">Reintentar consulta</Text></Pressable> : null}
    {uncertain ? <><Text className="mt-2 text-xs text-mp-red">El resultado no está confirmado. Se conservaron los mismos datos y la clave para evitar duplicados.</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar la misma solicitud" disabled={submitting} onPress={() => void state.submit(true)} className="mt-2 min-h-[44px] justify-center rounded-lg bg-mp-green px-3"><Text className="text-center text-xs font-bold text-white">Reintentar la misma solicitud</Text></Pressable></> : null}
    {showForm ? <>
      <Text className="mt-2 text-xs leading-4 text-mp-muted">Primero revisamos que tu dirección esté dentro de la cobertura. Cuando la aprobemos, podrás enviar tu pedido desde aquí.</Text>
      <Field label="Destinatario" value={form.recipientName} onChangeText={(value) => update('recipientName', value)} />
      <Field label="Teléfono" value={form.phone} onChangeText={(value) => update('phone', value)} />
      <Field label="Dirección" value={form.address} onChangeText={(value) => update('address', value)} multiline />
      <DeliveryLocationControls locationState={locationState} disabled={submitting || queue?.busy} />
      {location && !capturing ? (
        <DeliveryRoutePreview
          key={`${location.latitude},${location.longitude}`}
          destination={location}
          disabled={submitting || Boolean(queue?.busy)}
        />
      ) : null}
      <Field label="Referencias (opcional)" value={form.references} onChangeText={(value) => update('references', value)} multiline />
      {fieldError ? <Text className="mb-2 text-xs text-mp-red">{fieldError}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Solicitar revisión de cobertura" disabled={submitting || queue?.busy || capturing} onPress={() => void submitRequest()} className="min-h-[44px] justify-center rounded-xl bg-mp-green px-3">
        <Text className="text-center text-xs font-bold text-white">{submitting && !queue ? 'Enviando solicitud…' : 'Solicitar revisión de cobertura'}</Text>
      </Pressable>
    </> : null}
    {settings && !settings.enabled ? <Text className="mt-3 text-xs text-mp-muted">Domicilio está deshabilitado por el momento. Puedes consultar tus solicitudes anteriores.</Text> : null}
    {loading ? <Text className="mt-3 text-xs text-mp-muted">Cargando tus solicitudes…</Text> : null}
    {!loading && !error && !items.length ? <Text className="mt-3 text-xs text-mp-muted">Aún no tienes solicitudes de domicilio registradas.</Text> : null}
    {items.length ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showRequests }} accessibilityLabel={showRequests ? 'Ocultar mis solicitudes de domicilio' : 'Ver mis solicitudes de domicilio'} onPress={() => setShowRequests((value) => !value)} className="mt-2 min-h-[44px] justify-center self-start"><Text className="text-xs font-bold text-mp-green">{showRequests ? 'Ocultar mis solicitudes' : `Ver mis solicitudes (${total})`}</Text></Pressable> : null}
    {showRequests ? items.map((item) => <View key={item.id}><RequestItem item={item} onRefresh={state.refreshRequest} />{item.status === 'approved' && item.usableToday && cartItems.length ? <Pressable accessibilityRole="radio" accessibilityState={{ selected: selected?.id === item.id }} accessibilityLabel={selected?.id === item.id ? 'Cobertura seleccionada para este pedido' : 'Usar esta cobertura'} onPress={() => setSelectedId(item.id)} className="mt-2 min-h-[44px] flex-row items-center rounded-lg border border-mp-line bg-white px-3">{selected?.id === item.id ? <Check size={16} color={palette.green} style={{ marginRight: 6 }} /> : null}<Text className="text-xs font-semibold text-mp-forest">{selected?.id === item.id ? 'Seleccionada para este pedido' : 'Usar esta cobertura'}</Text></Pressable> : null}</View>) : null}
    {ordersState.submitError ? <Text accessibilityRole="alert" className="mt-2 text-xs text-mp-red">{ordersState.submitError}</Text> : null}
    {showRequests && total > 20 ? <View className="mt-3 flex-row justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Página anterior" className="min-h-[44px] justify-center" disabled={page <= 1} onPress={() => void state.load(page - 1, true)}><Text className="text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">Página {page}</Text><Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" className="min-h-[44px] justify-center" disabled={page * 20 >= total} onPress={() => void state.load(page + 1, true)}><Text className="text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
    {error.includes('sesión expiró') ? <Pressable accessibilityRole="button" accessibilityLabel="Volver a iniciar sesión" className="min-h-[44px] justify-center" onPress={logoutUser}><Text className="mt-2 text-xs font-bold text-mp-green">Volver a iniciar sesión</Text></Pressable> : null}
  </View>;
}
