import { useState } from 'react';
import { Stack } from 'expo-router';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCurrentUser } from '@/shared/session/sessionStore';
import { countLabel } from '@/shared/text/countLabel';
import palette from '@/shared/theme/palette.json';
import HeaderButton from '@/shared/ui/HeaderButton';
import useWaiterOrders from '@/features/waiter/hooks/useWaiterOrders';
import OrderDetailView from '@/features/waiter/components/OrderDetailView';
import { ActionButton, Notice, StatusBadge } from '@/features/waiter/components/WaiterOrderParts';

const filters = [
  { label: 'Todos', status: '' },
  { label: 'Recibidos', status: 'submitted' },
  { label: 'En preparación', status: 'preparing' },
  { label: 'Listos', status: 'ready' },
  { label: 'Entregados', status: 'delivered' },
  { label: 'Cancelados', status: 'cancelled' },
];

function OrderCard({ order, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle del pedido ${order.displayId}`}
      onPress={onPress}
      className="min-h-11 justify-center mb-3 rounded-2xl border border-mp-line bg-white p-3"
    >
      <View className="flex-row items-start justify-between">
        <View className="mr-2 flex-1">
          <Text className="text-xs font-bold text-mp-forest">Pedido {order.displayId}</Text>
          <Text className="mt-1 text-xs text-mp-muted">{order.tableLabel}</Text>
        </View>
        <View className="items-end">
          <StatusBadge status={order.status} label={order.statusLabel} />
          <Text className="mt-2 text-sm font-bold text-mp-forest">{order.totalLabel}</Text>
        </View>
      </View>
      <Text className="mt-2 text-xs text-mp-muted" numberOfLines={1}>
        {order.items.map((item) => `${item.quantity} x ${item.name}`).join(' · ')}
      </Text>
      <Text className="mt-1 text-xs text-mp-muted">{order.submittedLabel}</Text>
    </Pressable>
  );
}

function OrdersListContent({ state }) {
  if (state.loading) {
    return <Text className="py-8 text-center text-sm text-mp-muted">Cargando pedidos…</Text>;
  }
  if (state.error) {
    return (
      <View className="items-center rounded-2xl bg-white p-5">
        <Text className="mb-3 text-center text-xs text-mp-muted">No se pudo cargar la bandeja.</Text>
        <ActionButton label="Reintentar" onPress={state.refresh} />
      </View>
    );
  }
  if (!state.orders.length) {
    return (
      <View className="rounded-2xl bg-white p-5">
        <Text className="text-center text-sm font-semibold text-mp-ink">No hay pedidos en este filtro</Text>
        <Text className="mt-1 text-center text-xs text-mp-muted">Actualiza la bandeja para consultar cambios recientes.</Text>
      </View>
    );
  }
  return state.orders.map((order) => (
    <OrderCard key={order.id} order={order} onPress={() => state.selectOrder(order.id)} />
  ));
}

function CountCard({ label, value, note, highlighted = false }) {
  return (
    <View className="flex-1 rounded-xl bg-white p-3">
      <Text className="text-xs text-mp-muted">{label}</Text>
      <Text className="mt-1 text-xl font-bold text-mp-forest">{value ?? '—'}</Text>
      <Text className={`text-xs ${highlighted ? 'text-mp-green' : 'text-mp-muted'}`}>{note}</Text>
    </View>
  );
}

function FilterChips({ state, selectedFilter, disabled }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4 flex-grow-0"
      contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
    >
      {filters.map((filter) => {
        const selected = selectedFilter === filter.label;
        return (
          <Pressable
            key={filter.label}
            accessibilityRole="button"
            accessibilityLabel={`Filtrar por ${filter.label}`}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => state.selectFilter(filter.status)}
            className={`mr-2 min-h-11 justify-center rounded-full px-4 ${selected ? 'bg-mp-forest' : 'bg-white'}`}
          >
            <Text className={`text-xs font-semibold ${selected ? 'text-white' : 'text-mp-muted'}`}>
              {filter.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function PageButton({ Icon, label, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-lg bg-mp-mist"
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Icon size={20} color={palette.forest} />
    </Pressable>
  );
}

function Pagination({ state, disabled }) {
  return (
    <View className="mt-2 flex-row items-center justify-between rounded-xl bg-white px-3 py-2">
      <Text className="mr-2 flex-1 text-xs text-mp-muted">
        Página {state.page} de {state.pageCount} · {countLabel(state.total, 'pedido', 'pedidos')}
      </Text>
      <View className="flex-row gap-2">
        <PageButton Icon={ChevronLeft} label="Página anterior" disabled={state.page <= 1 || disabled} onPress={() => state.setPage(state.page - 1)} />
        <PageButton Icon={ChevronRight} label="Página siguiente" disabled={state.page >= state.pageCount || disabled} onPress={() => state.setPage(state.page + 1)} />
      </View>
    </View>
  );
}

function OrdersListView({ state }) {
  const selectedFilter = filters.find((filter) => filter.status === state.status)?.label || 'Todos';
  const canChangeList = !state.busy && !state.pendingOperation;
  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <Stack.Screen
        options={{
          title: 'Pedidos',
          headerLeft: undefined,
          headerRight: () => (
            <HeaderButton Icon={RefreshCw} label="Actualizar pedidos" disabled={state.loading || state.busy} onPress={state.refresh} />
          ),
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}
      >
        <Text className="mb-4 text-xs text-mp-muted">Pedidos de servicio en salón</Text>
        <Notice error={Boolean(state.error)}>{state.error}</Notice>
        <Notice>{state.refreshError}</Notice>
        <View className="mb-4 flex-row gap-2">
          <CountCard label="Recibidos" value={state.counts.submitted} note="Todos los pedidos locales" highlighted />
          <CountCard label="En preparación" value={state.counts.preparing} note="Todos los pedidos locales" />
        </View>
        <FilterChips state={state} selectedFilter={selectedFilter} disabled={!canChangeList} />
        <OrdersListContent state={state} />
        {!state.loading && !state.error && state.total > 0 ? <Pagination state={state} disabled={!canChangeList} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function OrderDetailFallback({ state }) {
  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 items-center justify-center bg-mp-cream px-6">
      <Stack.Screen options={{ title: 'Pedido', headerRight: undefined }} />
      {state.detailLoading ? (
        <Text className="mb-3 text-sm text-mp-muted">Cargando detalle del pedido…</Text>
      ) : (
        <>
          <Notice error>{state.detailError || 'No se pudo cargar el pedido.'}</Notice>
          <ActionButton label="Reintentar consulta" onPress={state.refreshDetail} />
        </>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver a pedidos"
        onPress={state.closeOrder}
        className="mt-4 min-h-11 items-center justify-center px-4"
      >
        <Text className="text-xs font-semibold text-mp-forest">Volver a pedidos</Text>
      </Pressable>
    </SafeAreaView>
  );
}

export default function WaiterOrdersScreen() {
  const [cancelReason, setCancelReason] = useState('');
  const permissions = getCurrentUser()?.permissions || [];
  const canManageOrders = permissions.includes('orders.manage');
  const state = useWaiterOrders({
    canReadOrders: permissions.includes('orders.read'),
    canManageOrders,
    canReadTables: permissions.includes('tables.read'),
  });

  if (!state.selectedId) return <OrdersListView state={state} />;
  if (!state.detail) return <OrderDetailFallback state={state} />;

  const detailState = {
    ...state,
    beginAction: (action) => {
      setCancelReason('');
      state.beginAction(action);
    },
    cancelConfirmation: () => state.cancelConfirmation(),
  };
  return (
    <OrderDetailView
      state={detailState}
      cancelReason={cancelReason}
      setCancelReason={setCancelReason}
      canManage={canManageOrders}
    />
  );
}
