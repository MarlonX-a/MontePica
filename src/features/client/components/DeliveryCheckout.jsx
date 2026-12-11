import { useCallback, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Clock3, MapPin, Plus } from 'lucide-react-native';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import {
  getAddressSelectionVersion,
  getSelectedAddressId,
  subscribeToAddressSelection,
} from '@/features/client/data/deliveryAddressSelection';
import {
  deliveryTotals,
  getDeliveryCheckout,
} from '@/features/client/data/deliveryCheckout';
import useDeliveryRequests from '@/features/client/hooks/useDeliveryRequests';
import useLivePolling from '@/shared/hooks/useLivePolling';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

function confirmSend(total, onConfirm) {
  const title = 'Enviar pedido a domicilio';
  const message = `Pagarás ${total} por transferencia. Luego sube la foto del comprobante en el seguimiento.`;
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Revisar', style: 'cancel' },
    { text: 'Enviar', onPress: onConfirm },
  ]);
}

function ChangeLink({ onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cambiar dirección de entrega"
      onPress={onPress}
      className="min-h-11 justify-center px-2"
    >
      <Text className="text-base font-bold text-mp-green">Cambiar</Text>
    </Pressable>
  );
}

function AddressCard({ checkout, queued, onChange, onAdd }) {
  if (queued) {
    return (
      <View className="flex-row items-center rounded-2xl border border-mp-line bg-white p-4">
        <Clock3 size={22} color={palette.olive} />
        <Text className="ml-3 flex-1 text-base text-mp-forest">
          Tu dirección se enviará al recuperar la conexión.
        </Text>
        <ChangeLink onPress={onAdd} />
      </View>
    );
  }
  if (checkout.stage === 'ready') {
    const { address } = checkout;
    return (
      <View className="flex-row items-start rounded-2xl border border-mp-line bg-white p-4">
        <MapPin size={22} color={palette.green} />
        <View className="ml-3 flex-1">
          <Text className="text-sm text-mp-muted">Entregar en</Text>
          <Text className="text-base font-semibold text-mp-forest">
            {address.address}
          </Text>
          <Text className="text-sm text-mp-muted">
            {address.recipientName} · {address.phone}
          </Text>
        </View>
        <ChangeLink onPress={onChange} />
      </View>
    );
  }
  if (checkout.stage === 'review') {
    return (
      <View
        accessibilityLiveRegion="polite"
        className="flex-row items-start rounded-2xl border border-mp-line bg-white p-4"
      >
        <Clock3 size={22} color={palette.olive} />
        <View className="ml-3 flex-1">
          <Text className="text-base font-semibold text-mp-forest">
            Dirección en revisión
          </Text>
          <Text className="text-sm text-mp-muted">
            {checkout.pendingRequest.address}
          </Text>
          <Text className="mt-1 text-sm text-mp-muted">
            Podrás enviar el pedido apenas la aprueben.
          </Text>
        </View>
        <ChangeLink onPress={onChange} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onAdd}
      className="min-h-16 flex-row items-center rounded-2xl border border-dashed border-mp-green bg-white p-4 active:opacity-80"
    >
      <Plus size={22} color={palette.green} />
      <Text className="ml-3 flex-1 text-base font-bold text-mp-green">
        Agrega una dirección de entrega
      </Text>
    </Pressable>
  );
}

function TotalRow({ label, value, strong = false }) {
  return (
    <View
      className={`flex-row justify-between ${strong ? 'mt-2 border-t border-mp-line pt-3' : 'mt-1'}`}
    >
      <Text
        className={
          strong
            ? 'text-lg font-bold text-mp-forest'
            : 'text-base text-mp-muted'
        }
      >
        {label}
      </Text>
      <Text
        className={
          strong
            ? 'text-xl font-bold text-mp-green'
            : 'text-base text-mp-forest'
        }
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * Delivery checkout inside the cart: one address card, the totals and one primary button.
 * The address list and the request form live on their own screens.
 */
export default function DeliveryCheckout({
  cartItems,
  submission,
  pendingSubmission,
  failureView,
  noticeId,
  onOrderCreated,
}) {
  const state = useDeliveryRequests(noticeId);
  const [notice, setNotice] = useState('');
  useSyncExternalStore(
    subscribeToAddressSelection,
    getAddressSelectionVersion,
    getAddressSelectionVersion,
  );
  const checkout = getDeliveryCheckout(
    state.items,
    getSelectedAddressId(state.clientId),
  );
  const queued = Boolean(state.queue?.operation);
  const productsCents = cartItems.reduce(
    (sum, item) => sum + Number(item.product.priceCents || 0) * item.quantity,
    0,
  );
  const totals = deliveryTotals(
    productsCents,
    checkout.address?.shippingFeeCents ?? state.settings?.shippingFeeCents,
  );
  const currency =
    checkout.address?.currency || state.settings?.currency || 'USD';
  const { load } = state;

  // The restaurant approves addresses from another device; keep the card current while the cart is open.
  const poll = useCallback(() => load(1, true), [load]);
  useLivePolling(poll);

  const openAddresses = () => router.push('/delivery-address');
  const addAddress = () => router.push('/delivery-address/new');

  const send = async () => {
    setNotice('');
    const latest = await state.refreshRequest(checkout.address.id);
    if (!latest || latest.status !== 'approved' || !latest.usableToday) {
      setNotice('Esta dirección ya no está disponible hoy. Elige otra.');
      return;
    }
    const total = deliveryTotals(
      productsCents,
      latest.shippingFeeCents,
    ).totalCents;
    confirmSend(formatMoney(total, latest.currency), () => {
      void submission.submitDelivery(cartItems, latest.id).then(onOrderCreated);
    });
  };

  if (state.loading && !state.items.length)
    return <ActivityIndicator color={palette.green} />;
  if (state.settings && !state.settings.enabled) {
    return (
      <Text className="rounded-2xl bg-mp-sand p-4 text-base text-mp-forest">
        El servicio a domicilio no está disponible ahora.
      </Text>
    );
  }

  const message =
    failureView || (notice ? <FailureMessage message={notice} /> : null);
  return (
    <View style={{ gap: 16 }}>
      <AddressCard
        checkout={checkout}
        queued={queued}
        onChange={openAddresses}
        onAdd={checkout.stage === 'missing' ? addAddress : openAddresses}
      />
      <View className="rounded-2xl bg-white p-4">
        <TotalRow
          label="Productos"
          value={formatMoney(totals.productsCents, currency)}
        />
        <TotalRow
          label="Envío"
          value={formatMoney(totals.shippingCents, currency)}
        />
        <TotalRow
          label="Total"
          value={formatMoney(totals.totalCents, currency)}
          strong
        />
      </View>
      {message}
      {!message && state.error ? (
        <FailureMessage
          message={state.error}
          actionLabel="Reintentar"
          onAction={() => void load(1, true)}
        />
      ) : null}
      {failureView ? null : (
        <ActionButton
          label={`Enviar pedido · ${formatMoney(totals.totalCents, currency)}`}
          busy={submission.submitting}
          disabled={checkout.stage !== 'ready' || Boolean(pendingSubmission)}
          onPress={() => void send()}
        />
      )}
    </View>
  );
}
