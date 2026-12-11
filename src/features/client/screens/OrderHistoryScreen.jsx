import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import FailureMessage from '@/features/client/components/FailureMessage';
import { StatusChip } from '@/features/client/components/OrderSummary';
import { orderOriginLabel } from '@/features/client/data/orderActions';
import {
  ORDER_TIMELINE_FILTERS,
  filterOrderTimeline,
} from '@/features/client/data/orderTimeline';
import useOrderTimeline from '@/features/client/hooks/useOrderTimeline';
import { logoutUser } from '@/shared/api/apiClient';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';
import { countLabel } from '@/shared/text/countLabel';
import palette from '@/shared/theme/palette.json';

function itemsPreview(order) {
  const names = order.items.map(
    (item) => `${item.quantity} ${item.productName || 'producto'}`,
  );
  return names.length > 2
    ? `${names.slice(0, 2).join(', ')} y ${countLabel(names.length - 2, 'más', 'más')}`
    : names.join(', ');
}

function OrderCard({ entry }) {
  const { order } = entry;
  const origin = orderOriginLabel(order);
  const modality = order.modality === 'delivery' ? 'A domicilio' : 'En la mesa';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre el seguimiento del pedido"
      onPress={() =>
        router.push({ pathname: '/order/[id]', params: { id: order.id } })
      }
      className="mb-3 flex-row items-center rounded-2xl border border-mp-line bg-white p-4 active:opacity-80"
    >
      <View className="mr-3 flex-1">
        <View className="flex-row flex-wrap items-center" style={{ gap: 8 }}>
          <StatusChip status={order.status} />
          {entry.paymentState === 'unpaid' ? (
            <Text className="text-xs font-semibold text-mp-red">
              Por pagar {formatMoney(entry.pendingCents, order.currency)}
            </Text>
          ) : null}
          {entry.paymentState === 'paid' ? (
            <Text className="text-xs font-semibold text-mp-flag">Pagado</Text>
          ) : null}
        </View>
        <Text numberOfLines={1} className="mt-2 text-base text-mp-forest">
          {itemsPreview(order)}
        </Text>
        <Text className="mt-0.5 text-sm text-mp-muted">
          {modality} · {formatDateTime(order.submittedAt)}
          {origin ? ` · ${origin}` : ''}
        </Text>
      </View>
      <Text className="mr-1 text-base font-bold text-mp-forest">
        {formatMoney(order.totalCents, order.currency)}
      </Text>
      <ChevronRight size={20} color={palette.muted} />
    </Pressable>
  );
}

function TimelineFilters({ timeline, filter, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4 flex-grow-0"
      contentContainerStyle={{ gap: 8 }}
    >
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
            className={`min-h-11 justify-center rounded-full px-4 ${selected ? 'bg-mp-forest' : 'border border-mp-line bg-white'}`}
          >
            <Text
              className={`text-sm ${selected ? 'font-semibold text-white' : 'text-mp-muted'}`}
            >
              {label} ({count})
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function OrderHistoryScreen() {
  const history = useOrderTimeline();
  const [filter, setFilter] = useState('all');
  const visible = filterOrderTimeline(history.timeline, filter);

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 24,
        }}
      >
        <TimelineFilters
          timeline={history.timeline}
          filter={filter}
          onChange={setFilter}
        />
        {history.loading ? <ActivityIndicator color={palette.green} /> : null}
        {history.error ? (
          <View className="mb-3">
            <FailureMessage
              message={history.error}
              actionLabel={
                history.errorStatus === 401
                  ? 'Volver a iniciar sesión'
                  : 'Reintentar'
              }
              onAction={
                history.errorStatus === 401
                  ? () => void logoutUser()
                  : () => void history.refresh()
              }
            />
          </View>
        ) : null}
        {!history.loading && !history.error && !visible.length ? (
          <Text className="py-6 text-center text-base text-mp-muted">
            {history.timeline.length
              ? 'No hay pedidos con este filtro.'
              : 'Aún no tienes pedidos.'}
          </Text>
        ) : null}
        {visible.map((entry) => (
          <OrderCard key={entry.order.id} entry={entry} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
