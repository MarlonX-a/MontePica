import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { formatOrderDate, getOrderStatusLabel } from '@/features/client/data/orderMapper';
import { ORDER_TIMELINE_FILTERS, filterOrderTimeline, withProductNames } from '@/features/client/data/orderTimeline';
import useOrderTimeline from '@/features/client/hooks/useOrderTimeline';
import { logoutUser } from '@/shared/api/apiClient';
import DeliveryReceiptPanel from '@/features/client/components/DeliveryReceiptPanel';
import OrderLifecyclePanel from '@/features/client/components/OrderLifecyclePanel';
import OrderPayments from '@/features/client/components/OrderPayments';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';
import { formatMoney } from '@/shared/format/formatMoney';

const shortIdOf = (order) => (order.id ? order.id.slice(0, 8).toUpperCase() : '—');

function PaymentBadge({ entry }) {
  if (entry.paymentState === 'paid') {
    return <View className="rounded-full bg-mp-mist px-3 py-1"><Text className="text-xs font-semibold text-mp-green">Pagado</Text></View>;
  }
  if (entry.paymentState === 'unpaid') {
    return <View className="rounded-full border border-mp-red px-3 py-1"><Text className="text-xs font-semibold text-mp-red">Por pagar · {formatMoney(entry.pendingCents, entry.order.currency)}</Text></View>;
  }
  return null;
}

function OrderCard({ entry, onPress }) {
  const { order } = entry;
  const units = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle del pedido ${shortIdOf(order)}`}
      onPress={onPress}
      className="mb-3 rounded-2xl border border-mp-line bg-white p-4"
    >
      <View className="flex-row items-start justify-between">
        <View className="mr-3 flex-1">
          <Text className="text-xs font-semibold text-mp-muted">
            {order.modality === 'delivery' ? 'DOMICILIO' : 'SALÓN'} · {shortIdOf(order)}
          </Text>
          <Text className="mt-1 text-sm font-bold text-mp-forest">{getOrderStatusLabel(order.status)}</Text>
        </View>
        <Text className="text-sm font-bold text-mp-green">{formatMoney(order.totalCents, order.currency)}</Text>
      </View>
      <Text className="mt-2 text-xs text-mp-muted">
        {formatOrderDate(order.submittedAt)} · {countLabel(order.items.length, 'producto', 'productos')} · {units} unidades
      </Text>
      <View className="mt-2 flex-row"><PaymentBadge entry={entry} /></View>
    </Pressable>
  );
}

function OrderDetailSheet({ entry, onClose, onUpdated, refresh }) {
  const { order, account, payments } = entry;
  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[90%] rounded-t-3xl bg-mp-cream p-5">
          <View className="mb-2 flex-row items-center justify-between">
            <View>
              <Text className="text-base font-bold text-mp-forest">Pedido {shortIdOf(order)}</Text>
              <Text className="text-xs text-mp-muted">{order.modality === 'delivery' ? 'Domicilio' : 'Salón'} · {getOrderStatusLabel(order.status)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar detalle" onPress={onClose} className="h-11 w-11 items-center justify-center">
              <X size={24} color={palette.green} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {order.delivery ? (
              <>
                <Text className="mt-2 text-xs leading-5 text-mp-muted">
                  {order.delivery.recipientName}{'\n'}{order.delivery.phone}{'\n'}{order.delivery.address}
                  {'\n'}Envío: {formatMoney(order.shippingCents, order.currency)}
                </Text>
                <DeliveryReceiptPanel key={order.id} order={order} onUpdated={onUpdated} />
              </>
            ) : null}
            <OrderLifecyclePanel key={order.id} order={order} onUpdated={onUpdated} refreshOrders={refresh} />
            <OrderPayments account={account} payments={payments} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function TimelineFilters({ timeline, filter, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4" contentContainerStyle={{ gap: 8 }}>
      {ORDER_TIMELINE_FILTERS.map(({ value, label }) => {
        const selected = filter === value;
        const count = filterOrderTimeline(timeline, value).length;
        return (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${label}, ${count}`}
            onPress={() => onChange(value)}
            className={`min-h-[44px] justify-center rounded-full px-4 ${selected ? 'bg-mp-forest' : 'border border-mp-line bg-white'}`}
          >
            <Text className={`text-xs ${selected ? 'text-white' : 'text-mp-muted'}`}>{label} ({count})</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function OrderHistoryScreen() {
  const history = useOrderTimeline();
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [updatedOrder, setUpdatedOrder] = useState(null);
  const visible = filterOrderTimeline(history.timeline, filter);
  const selectedEntry = history.timeline.find((entry) => entry.order.id === selectedId);
  const detailEntry = selectedEntry && updatedOrder?.id === selectedId
    ? { ...selectedEntry, order: withProductNames(updatedOrder, selectedEntry.account) }
    : selectedEntry;

  const closeDetail = () => {
    setSelectedId(null);
    setUpdatedOrder(null);
  };

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 }}
      >
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xs text-mp-muted">{countLabel(history.total, 'pedido registrado', 'pedidos registrados')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Actualizar pedidos"
            disabled={history.loading || history.refreshing}
            onPress={() => void history.refresh()}
            className="min-h-[44px] justify-center rounded-xl border border-mp-line bg-white px-4"
          >
            <Text className="text-xs font-bold text-mp-forest">{history.refreshing ? 'Actualizando…' : 'Actualizar'}</Text>
          </Pressable>
        </View>
        <TimelineFilters timeline={history.timeline} filter={filter} onChange={setFilter} />
        {history.loading ? <ActivityIndicator color={palette.green} /> : null}
        {history.error ? (
          <View className="mb-3 rounded-xl bg-mp-mist px-3 py-3">
            <Text accessibilityRole="alert" className="text-xs leading-5 text-mp-red">{history.error}</Text>
            {history.errorStatus === 401 ? (
              <Pressable accessibilityRole="button" onPress={logoutUser} className="min-h-[44px] justify-center">
                <Text className="text-xs font-bold text-mp-green">Volver a iniciar sesión</Text>
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => void history.refresh()} className="min-h-[44px] justify-center">
                <Text className="text-xs font-bold text-mp-green">Reintentar</Text>
              </Pressable>
            )}
          </View>
        ) : null}
        {!history.loading && !history.error && !visible.length ? (
          <Text className="py-6 text-center text-xs text-mp-muted">
            {history.timeline.length ? 'No hay pedidos con este filtro.' : 'Aún no tienes pedidos registrados.'}
          </Text>
        ) : null}
        {visible.map((entry) => <OrderCard key={entry.order.id} entry={entry} onPress={() => setSelectedId(entry.order.id)} />)}
      </ScrollView>
      {detailEntry ? (
        <OrderDetailSheet entry={detailEntry} onClose={closeDetail} onUpdated={setUpdatedOrder} refresh={history.refresh} />
      ) : null}
    </SafeAreaView>
  );
}
