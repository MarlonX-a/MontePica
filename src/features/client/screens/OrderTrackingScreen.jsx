import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import OrderActions from '@/features/client/components/OrderActions';
import OrderStatusStepper from '@/features/client/components/OrderStatusStepper';
import OrderSummary from '@/features/client/components/OrderSummary';
import StatusBanner from '@/features/client/components/StatusBanner';
import TransferReceiptPanel from '@/features/client/components/TransferReceiptPanel';
import { orderOriginLabel } from '@/features/client/data/orderActions';
import useOrderTracking from '@/features/client/hooks/useOrderTracking';
import { logoutUser } from '@/shared/api/apiClient';
import { formatDateTime } from '@/shared/format/formatDateTime';
import palette from '@/shared/theme/palette.json';

const firstParam = (value) => (Array.isArray(value) ? value[0] : value);

export default function OrderTrackingScreen() {
  const params = useLocalSearchParams();
  const orderId = firstParam(params.id);
  const table = firstParam(params.table);
  const tracking = useOrderTracking(orderId);
  const { order } = tracking;

  if (!order) {
    return (
      <SafeAreaView
        edges={['left', 'right', 'bottom']}
        className="flex-1 justify-center bg-mp-cream px-5"
      >
        {tracking.error ? (
          <FailureMessage
            message={tracking.error}
            actionLabel={
              tracking.errorStatus === 401
                ? 'Volver a iniciar sesión'
                : 'Reintentar'
            }
            onAction={
              tracking.errorStatus === 401
                ? () => void logoutUser()
                : () => void tracking.refresh()
            }
          />
        ) : (
          <ActivityIndicator color={palette.green} />
        )}
      </SafeAreaView>
    );
  }

  const isDelivery = order.modality === 'delivery';
  const orderMore = () =>
    router.navigate({
      pathname: '/menu',
      params: isDelivery
        ? { service: 'delivery' }
        : { service: 'dine-in', table, visitId: order.visitId },
    });
  const origin = orderOriginLabel(order);

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      className="flex-1 bg-mp-cream"
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 16 }}
      >
        <StatusBanner
          message={tracking.banner}
          onDismiss={tracking.dismissBanner}
        />
        <View>
          <Text
            accessibilityRole="header"
            className="text-xl font-bold text-mp-forest"
          >
            {isDelivery
              ? 'Pedido a domicilio'
              : `Pedido de ${table || 'tu mesa'}`}
          </Text>
          <Text className="text-sm text-mp-muted">
            Enviado el {formatDateTime(order.submittedAt)}
            {origin ? ` · ${origin}` : ''}
          </Text>
        </View>
        <OrderStatusStepper order={order} events={tracking.events} />
        <OrderSummary order={order} showStatus={false} />
        {tracking.error ? (
          <FailureMessage message={`${tracking.error} Seguimos intentando.`} />
        ) : null}
        <OrderActions
          order={order}
          onUpdated={tracking.onOrderUpdated}
          refreshOrder={tracking.refresh}
        />
        {isDelivery && order.settlement?.id ? (
          <TransferReceiptPanel
            key={order.id}
            order={order}
            onUpdated={tracking.onOrderUpdated}
          />
        ) : null}
        <ActionButton label="Pedir algo más" onPress={orderMore} />
        {order.accountId ? (
          <ActionButton
            label="Ver cuenta"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/bill/[id]',
                params: { id: order.accountId, ...(table ? { table } : {}) },
              })
            }
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
