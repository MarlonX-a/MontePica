import { useCallback, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import ActionButton from '@/features/client/components/ActionButton';
import DeliveryNotificationControls from '@/features/client/components/DeliveryNotificationControls';
import FailureMessage from '@/features/client/components/FailureMessage';
import {
  getAddressSelectionVersion,
  getSelectedAddressId,
  selectAddress,
  subscribeToAddressSelection,
} from '@/features/client/data/deliveryAddressSelection';
import {
  getDeliveryCheckout,
  usableAddresses,
} from '@/features/client/data/deliveryCheckout';
import useDeliveryRequests from '@/features/client/hooks/useDeliveryRequests';
import useLivePolling from '@/shared/hooks/useLivePolling';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

function AddressOption({ request, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-16 flex-row items-center rounded-2xl bg-white p-4 active:opacity-80 ${selected ? 'border-2 border-mp-green' : 'border border-mp-line'}`}
    >
      <View className="mr-3 flex-1">
        <Text className="text-base font-semibold text-mp-forest">
          {request.address}
        </Text>
        <Text className="text-sm text-mp-muted">
          {request.recipientName} · Envío{' '}
          {formatMoney(request.shippingFeeCents, request.currency)}
        </Text>
      </View>
      {selected ? <Check size={22} color={palette.green} /> : null}
    </Pressable>
  );
}

function StatusRow({ title, detail, tone }) {
  return (
    <View className="rounded-2xl border border-mp-line bg-white p-4">
      <Text className={`text-sm font-bold ${tone}`}>{title}</Text>
      <Text className="text-base text-mp-forest">{detail}</Text>
    </View>
  );
}

// Picks the delivery address for the cart. Only addresses approved for today can be picked.
export default function DeliveryAddressScreen() {
  const state = useDeliveryRequests();
  useSyncExternalStore(
    subscribeToAddressSelection,
    getAddressSelectionVersion,
    getAddressSelectionVersion,
  );
  const { load } = state;
  const poll = useCallback(() => load(1, true), [load]);
  useLivePolling(poll);

  const checkout = getDeliveryCheckout(
    state.items,
    getSelectedAddressId(state.clientId),
  );
  const addresses = usableAddresses(state.items);
  const reviewing = state.items.filter((item) => item.status === 'pending');
  const latest = state.items[0];
  const rejected = latest?.status === 'rejected' ? latest : null;
  const enabled = state.settings?.enabled !== false;

  const pick = (request) => {
    selectAddress(state.clientId, request.id);
    router.back();
  };

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      className="flex-1 bg-mp-cream"
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, gap: 12 }}
      >
        {state.loading && !state.items.length ? (
          <ActivityIndicator color={palette.green} />
        ) : null}
        {state.error ? (
          <FailureMessage
            message={state.error}
            actionLabel="Reintentar"
            onAction={() => void load(1, true)}
          />
        ) : null}
        {!enabled ? (
          <Text className="text-base text-mp-forest">
            El servicio a domicilio no está disponible ahora.
          </Text>
        ) : null}
        {addresses.length ? (
          <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
            <Text className="text-sm font-semibold text-mp-muted">
              Aprobadas para hoy
            </Text>
            {addresses.map((request) => (
              <AddressOption
                key={request.id}
                request={request}
                selected={request.id === checkout.address?.id}
                onPress={() => pick(request)}
              />
            ))}
          </View>
        ) : null}
        {reviewing.map((request) => (
          <StatusRow
            key={request.id}
            title="En revisión"
            detail={request.address}
            tone="text-mp-olive"
          />
        ))}
        {state.queue?.operation ? (
          <StatusRow
            title="Pendiente de envío"
            detail="Se enviará al recuperar la conexión."
            tone="text-mp-olive"
          />
        ) : null}
        {rejected ? (
          <StatusRow
            title="No aprobada"
            detail={
              rejected.rejectionReason
                ? `${rejected.address}. ${rejected.rejectionReason}`
                : rejected.address
            }
            tone="text-mp-red"
          />
        ) : null}
        {!state.loading &&
        !addresses.length &&
        !reviewing.length &&
        !rejected &&
        enabled ? (
          <Text className="text-base text-mp-muted">
            Aún no tienes direcciones aprobadas.
          </Text>
        ) : null}
        {enabled ? (
          <ActionButton
            label="Agregar dirección"
            variant="secondary"
            className="mt-2"
            onPress={() => router.push('/delivery-address/new')}
          />
        ) : null}
        {reviewing.length ? <DeliveryNotificationControls /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
