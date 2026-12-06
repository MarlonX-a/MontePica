import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { ChevronLeft, RefreshCw } from 'lucide-react-native';
import HeaderButton from '@/shared/ui/HeaderButton';
import { tones } from '@/shared/theme/tones';
import {
  ActionButton,
  Notice,
  StatusBadge,
} from '@/features/waiter/components/WaiterOrderParts';

const actions = {
  'start-preparation': { label: 'Iniciar preparación' },
  cancel: { label: 'Cancelar pedido' },
  ready: { label: 'Marcar listo' },
  deliver: { label: 'Marcar entregado' },
};

const transitionsByStatus = {
  submitted: ['start-preparation', 'cancel'],
  preparing: ['ready'],
  ready: ['deliver'],
  delivered: [],
  cancelled: [],
};

const instructions = {
  'start-preparation': 'El pedido cambiará a En preparación. Se validarán la jornada y el inventario.',
  ready: 'El pedido cambiará a Listo para su entrega.',
  deliver: 'El pedido quedará marcado como Entregado.',
  cancel: 'El pedido recibido se cancelará y se liberarán las reservas de inventario.',
};

function PendingOperationPanel({ state }) {
  if (!state.pendingOperation) return null;
  const tone = tones.warning;
  return (
    <View className="mb-3 rounded-xl p-3" style={{ backgroundColor: tone.background }}>
      <Text className="mb-2 text-xs font-semibold" style={{ color: tone.text }}>
        El resultado todavía no está confirmado. Puedes revisar el estado del pedido o repetir la misma operación.
      </Text>
      <View className="flex-row">
        <View className="mr-2 flex-1">
          <ActionButton label={state.reconciling ? 'Consultando…' : 'Consultar estado'} secondary disabled={state.reconciling || state.busy} onPress={state.reconcilePending} />
        </View>
        <View className="flex-1">
          <ActionButton label={state.busy ? 'Enviando…' : 'Reintentar operación'} disabled={state.reconciling || state.busy} onPress={state.retryPending} />
        </View>
      </View>
    </View>
  );
}

function OrderItem({ item }) {
  return (
    <View className="mb-3 flex-row items-start">
      <View className="mr-2 h-8 min-w-8 items-center justify-center rounded-lg bg-mp-mist px-2">
        <Text className="text-xs font-bold text-mp-green">{item.quantity} x</Text>
      </View>
      <View className="flex-1">
        <Text className="text-xs font-semibold text-mp-forest">{item.name}</Text>
        {item.notes ? <Text className="mt-0.5 text-xs text-mp-muted">{item.notes}</Text> : null}
        <Text className="mt-0.5 text-xs text-mp-muted">{item.unitPriceLabel} por unidad</Text>
      </View>
      <Text className="text-xs font-semibold text-mp-ink">{item.subtotalLabel}</Text>
    </View>
  );
}

function OrderInformation({ order }) {
  return (
    <View className="rounded-2xl bg-white p-4">
      <View className="flex-row items-start justify-between">
        <View className="mr-2 flex-1">
          <Text className="text-lg font-bold text-mp-forest">{order.tableLabel}</Text>
          <Text className="mt-1 text-xs text-mp-muted">Recibido: {order.submittedLabel}</Text>
          {order.tableUnavailable ? (
            <Text className="mt-1 text-xs text-mp-muted">
              {order.visitId
                ? `No se encontró la mesa de esta visita. Referencia ${order.visitId.slice(0, 8).toUpperCase()}`
                : 'Este pedido no tiene una mesa asociada.'}
            </Text>
          ) : null}
        </View>
        <StatusBadge status={order.status} label={order.statusLabel} />
      </View>
      <View className="mt-5 border-t border-mp-line pt-4">
        <Text className="mb-3 text-sm font-semibold text-mp-ink">Productos</Text>
        {order.items.map((item) => <OrderItem key={item.id} item={item} />)}
      </View>
      {order.notes ? (
        <View className="border-t border-mp-line py-3">
          <Text className="text-xs font-semibold text-mp-ink">Nota del pedido</Text>
          <Text className="mt-1 text-xs text-mp-muted">{order.notes}</Text>
        </View>
      ) : null}
      <View className="mt-1 flex-row items-center justify-between border-t border-mp-line pt-4">
        <Text className="text-sm font-semibold text-mp-ink">Total</Text>
        <Text className="text-xl font-bold text-mp-green">{order.totalLabel}</Text>
      </View>
    </View>
  );
}

function OrderHistory({ history }) {
  return (
    <View className="mt-4 rounded-2xl bg-white p-4">
      <Text className="mb-3 text-sm font-semibold text-mp-ink">Historial del pedido</Text>
      {history.length ? history.map((event, index) => (
        <View key={`${event.occurredAt}-${index}`} className="mb-3 border-l-2 border-mp-line pl-3">
          <Text className="text-xs font-semibold text-mp-forest">{event.label}</Text>
          <Text className="mt-1 text-xs text-mp-muted">{event.occurredLabel}</Text>
          {event.reason ? <Text className="mt-1 text-xs text-mp-muted">Motivo: {event.reason}</Text> : null}
        </View>
      )) : (
        <Text className="text-xs text-mp-muted">No hay eventos del pedido.</Text>
      )}
    </View>
  );
}

function CancelReasonField({ state, cancelReason, setCancelReason }) {
  return (
    <>
      <Text className="mb-1 mt-3 text-xs font-semibold text-mp-ink">Motivo de cancelación</Text>
      <TextInput
        accessibilityLabel="Motivo de cancelación"
        value={cancelReason}
        onChangeText={setCancelReason}
        editable={!state.busy}
        maxLength={500}
        multiline
        textAlignVertical="top"
        placeholder="Escribe el motivo (máximo 500 caracteres)"
        className="min-h-20 rounded-xl border border-mp-line bg-white px-3 py-2 text-xs text-mp-forest"
      />
      <Text className="mt-1 text-right text-xs text-mp-muted">{cancelReason.length}/500</Text>
    </>
  );
}

function ActionConfirmation({ action, state, cancelReason, setCancelReason }) {
  if (!state.confirmation) return null;
  return (
    <View className="mt-4 rounded-2xl border border-mp-line bg-mp-mist p-4">
      <Text className="text-sm font-bold text-mp-ink">Confirmar: {actions[action]?.label}</Text>
      <Text className="mt-2 text-xs leading-5 text-mp-muted">{instructions[action] || ''}</Text>
      {action === 'cancel' ? (
        <CancelReasonField state={state} cancelReason={cancelReason} setCancelReason={setCancelReason} />
      ) : null}
      <View className="mt-3 flex-row">
        <View className="mr-2 flex-1">
          <ActionButton label="Volver" secondary disabled={state.busy} onPress={state.cancelConfirmation} />
        </View>
        <View className="flex-1">
          <ActionButton label={state.busy ? 'Guardando…' : 'Confirmar'} disabled={state.busy} onPress={() => state.confirmAction(cancelReason)} />
        </View>
      </View>
    </View>
  );
}

function OrderActions({ state, cancelReason, setCancelReason, canManage }) {
  const transitionActions = transitionsByStatus[state.detail.status] || [];
  const canChange = canManage && !state.busy && !state.detailLoading && !state.pendingOperation;
  return (
    <>
      {transitionActions.length && canManage && !state.pendingOperation ? (
        <View className="mt-4">
          <Text className="mb-2 text-sm font-semibold text-mp-ink">Acciones</Text>
          {transitionActions.map((action) => (
            <View key={action} className="mb-2">
              <ActionButton label={actions[action].label} disabled={!canChange} secondary={action === 'cancel'} onPress={() => state.beginAction(action)} />
            </View>
          ))}
        </View>
      ) : null}
      {!canManage ? (
        <Text className="mt-4 text-center text-xs text-mp-muted">
          Tu cuenta puede consultar pedidos, pero no tiene el permiso orders.manage para cambiarlos.
        </Text>
      ) : null}
      <ActionConfirmation action={state.confirmation?.action} state={state} cancelReason={cancelReason} setCancelReason={setCancelReason} />
    </>
  );
}

function DetailHeader({ state, order }) {
  return (
    <Stack.Screen
      options={{
        title: `Pedido ${order.displayId}`,
        headerLeft: () => (
          <HeaderButton
            Icon={ChevronLeft}
            label="Volver a pedidos"
            disabled={state.busy || Boolean(state.pendingOperation)}
            onPress={state.closeOrder}
          />
        ),
        headerRight: () => (
          <HeaderButton
            Icon={RefreshCw}
            label="Actualizar detalle"
            disabled={state.busy || state.detailLoading}
            onPress={state.refreshDetail}
          />
        ),
      }}
    />
  );
}

export default function OrderDetailView({ state, cancelReason, setCancelReason, canManage }) {
  const { detail: order } = state;
  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <DetailHeader state={state} order={order} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}
      >
        <Notice error={Boolean(state.detailError)}>{state.detailError}</Notice>
        <Notice>{state.notice}</Notice>
        <Notice error={Boolean(state.refreshError)}>{state.refreshError}</Notice>
        {state.refreshError ? (
          <View className="mb-3">
            <ActionButton label="Reintentar consulta de bandeja" secondary onPress={state.refresh} disabled={state.busy} />
          </View>
        ) : null}
        <PendingOperationPanel state={state} />
        <OrderInformation order={order} />
        <OrderHistory history={order.history} />
        <OrderActions state={state} cancelReason={cancelReason} setCancelReason={setCancelReason} canManage={canManage} />
      </ScrollView>
    </SafeAreaView>
  );
}
