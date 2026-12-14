import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import SheetModal from '@/features/admin/components/SheetModal';
import { Badge, Button } from '@/features/admin/components/AdminUI';
import {
  AmountSummary,
  OrderLines,
} from '@/features/admin/components/OrderLines';
import { orderLineRows } from '@/features/admin/data/billingMapper';
import {
  elapsedLabel,
  nextOrderAction,
  orderStatus,
} from '@/features/admin/data/ordersBoardMapper';
import { useAdminOrderDetail } from '@/features/admin/hooks/useAdminOrdersBoard';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const MAX_REASON = 500;

function totalsRows(order) {
  const rows = [];
  if (order.shippingCents > 0) {
    rows.push({
      label: 'Productos',
      value: formatMoney(order.productsCents, order.currency),
      highlight: false,
    });
    rows.push({
      label: 'Envío',
      value: formatMoney(order.shippingCents, order.currency),
      highlight: false,
    });
  }
  rows.push({
    label: 'Total',
    value: formatMoney(order.totalCents, order.currency),
    highlight: true,
  });
  return rows;
}

function DeliveryInfo({ delivery }) {
  if (!delivery) return null;
  return (
    <View className="mb-3 rounded-2xl bg-white p-4">
      <Text className="text-base font-semibold text-mp-forest">
        {delivery.recipientName}
      </Text>
      <Text className="mt-1 text-sm text-mp-ink">{delivery.address}</Text>
      {delivery.references ? (
        <Text className="text-sm text-mp-muted">{delivery.references}</Text>
      ) : null}
      <Text className="mt-1 text-sm text-mp-ink">{delivery.phone}</Text>
    </View>
  );
}

function CancelOrder({ model }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (!open) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cancelar pedido"
        onPress={() => setOpen(true)}
        disabled={model.busy}
        className="min-h-11 items-center justify-center"
      >
        <Text className="text-base font-semibold text-mp-red">
          Cancelar pedido
        </Text>
      </Pressable>
    );
  }
  return (
    <View className="mt-2 gap-2 rounded-2xl bg-white p-4">
      <TextInput
        accessibilityLabel="Motivo de la cancelación"
        value={reason}
        onChangeText={setReason}
        maxLength={MAX_REASON}
        placeholder="Motivo que verá el cliente"
        placeholderTextColor={palette.muted}
        className="min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest"
      />
      <Button
        disabled={model.busy || !reason.trim()}
        onPress={() => void model.cancel(reason.trim())}
      >
        Confirmar cancelación
      </Button>
      <Button secondary disabled={model.busy} onPress={() => setOpen(false)}>
        Volver
      </Button>
    </View>
  );
}

export default function OrderSheet({
  isPastDay = false,
  orderId,
  title,
  nameFor,
  permissions,
  onClose,
  onChanged,
}) {
  const model = useAdminOrderDetail(orderId, onChanged);
  const { order } = model;
  const status = order ? orderStatus(order.status) : null;
  const action =
    order && !model.pending
      ? nextOrderAction(order, permissions, { isPastDay })
      : null;

  return (
    <SheetModal
      visible
      title={title}
      onClose={onClose}
      closeDisabled={model.busy}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {model.loading ? <ActivityIndicator color={palette.green} /> : null}
          {order ? (
            <>
              <View className="mb-3 flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-base text-mp-ink">
                  Hace {elapsedLabel(order.submittedAt)}
                </Text>
                <Badge tone={status.tone}>{status.label}</Badge>
              </View>
              <DeliveryInfo delivery={order.delivery} />
              <View className="rounded-2xl bg-white px-4 pb-3 pt-1">
                <OrderLines
                  rows={orderLineRows(order.items, order.currency, nameFor)}
                />
                <AmountSummary rows={totalsRows(order)} />
              </View>
              {order.notes ? (
                <Text className="mt-3 text-sm text-mp-ink">
                  Nota: {order.notes}
                </Text>
              ) : null}
            </>
          ) : null}
          {model.message.text ? (
            <View
              className={`mt-3 rounded-xl p-3 ${model.message.isError ? 'bg-mp-rose' : 'bg-mp-mist'}`}
            >
              <Text
                accessibilityRole="alert"
                className={`text-sm ${model.message.isError ? 'text-mp-red' : 'text-mp-forest'}`}
              >
                {model.message.text}
              </Text>
              {model.pending ? (
                <View className="mt-3 gap-2">
                  <Button
                    disabled={model.busy}
                    onPress={() => void model.refresh()}
                  >
                    Actualizar pedido
                  </Button>
                  <Button
                    secondary
                    disabled={model.busy}
                    onPress={() => void model.retry()}
                  >
                    Reintentar
                  </Button>
                </View>
              ) : null}
            </View>
          ) : null}
          {action ? (
            <View className="mt-4">
              <Button
                disabled={model.busy}
                onPress={() => void model.advance(action.action)}
              >
                {model.busy ? 'Guardando…' : action.label}
              </Button>
            </View>
          ) : null}
          {order?.status === 'submitted' &&
          permissions.includes('orders.manage') &&
          !model.pending ? (
            <CancelOrder model={model} />
          ) : null}
          {order ? (
            <Text className="mt-4 text-center text-xs text-mp-muted">
              Recibido {formatDateTime(order.submittedAt)}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SheetModal>
  );
}
