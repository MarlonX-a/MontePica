import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import SheetModal from '@/features/admin/components/SheetModal';
import { Badge, Button } from '@/features/admin/components/AdminUI';
import AccountActions from '@/features/admin/components/billing/AccountActions';
import {
  AmountSummary,
  OrderLines,
} from '@/features/admin/components/OrderLines';
import {
  accountAmountRows,
  accountPrimaryAction,
  accountStatus,
  describePlace,
  orderLineRows,
  paymentRow,
} from '@/features/admin/data/billingMapper';
import { formatDateTime } from '@/shared/format/formatDateTime';
import palette from '@/shared/theme/palette.json';

function Payments({ payments }) {
  return (
    <View className="mt-4">
      <Text
        accessibilityRole="header"
        className="mb-2 text-lg font-bold text-mp-forest"
      >
        Pagos
      </Text>
      <View className="rounded-2xl bg-white px-4">
        {payments.map(paymentRow).map((row, index) => (
          <View
            key={row.key}
            className={`flex-row items-start justify-between gap-3 py-3 ${index ? 'border-t border-mp-line' : ''}`}
          >
            <View className="flex-1">
              <Text className="text-base text-mp-forest">{row.title}</Text>
              <Text className="text-sm text-mp-muted">
                {row.status}
                {row.createdAt ? ` · ${formatDateTime(row.createdAt)}` : ''}
              </Text>
              {row.detail ? (
                <Text className="text-sm text-mp-ink">{row.detail}</Text>
              ) : null}
            </View>
            <Text className="text-base font-semibold text-mp-forest">
              {row.amount}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function OperationNotice({ model }) {
  if (!model.message.text) return null;
  return (
    <View
      className={`mt-3 rounded-xl p-3 ${model.message.isError ? 'bg-mp-rose' : 'bg-mp-mist'}`}
    >
      <Text
        accessibilityRole="alert"
        className={`text-sm ${model.message.isError ? 'text-mp-red' : 'text-mp-forest'}`}
      >
        {model.message.text}
      </Text>
      {model.operation ? (
        <View className="mt-3 gap-2">
          <Button
            disabled={model.busy}
            onPress={() => void model.refreshDetail()}
          >
            Actualizar cuenta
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
  );
}

export default function AccountSheet({ model, permissions }) {
  const [showPayments, setShowPayments] = useState(false);
  const detail = model.detail;
  if (!detail) return null;
  const { account, payments } = detail;
  const place = describePlace(account, model.places);
  const status = accountStatus(account);
  const action = model.operation
    ? null
    : accountPrimaryAction(account, payments, permissions);
  const isOpen = account.status === 'open';
  const canCancelCharge =
    isOpen &&
    Boolean(account.pendingSettlement) &&
    permissions.includes('settlements.manage') &&
    !model.operation;
  const paymentsVisible = payments.length > 0 && (isOpen || showPayments);

  return (
    <SheetModal
      visible
      title={place.title}
      onClose={model.close}
      closeDisabled={model.busy}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-3 flex-row items-center justify-between gap-3">
            <Text className="flex-1 text-base text-mp-ink">
              {place.subtitle ||
                (account.modality === 'local'
                  ? 'Cliente en mesa'
                  : 'Pedido a domicilio')}
            </Text>
            <Badge tone={status.tone}>{status.label}</Badge>
          </View>
          {detail.loading ? (
            <ActivityIndicator className="mb-3" color={palette.green} />
          ) : null}
          {detail.loadError ? (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-sm text-mp-red"
            >
              {detail.loadError}
            </Text>
          ) : null}
          <View className="rounded-2xl bg-white px-4 pb-3 pt-1">
            <OrderLines rows={orderLineRows(account.items, account.currency)} />
            <AmountSummary rows={accountAmountRows(account)} />
          </View>
          {account.modality !== 'local' && isOpen ? (
            <Text className="mt-3 text-sm text-mp-muted">
              Los domicilios se pagan por transferencia y se revisan en
              Domicilios.
            </Text>
          ) : null}
          <OperationNotice model={model} />
          <AccountActions
            key={`${action?.kind}-${account.status}`}
            account={account}
            action={showPayments && action?.kind === 'payments' ? null : action}
            model={model}
            canCancelCharge={canCancelCharge}
            onShowPayments={() => setShowPayments(true)}
          />
          {paymentsVisible ? <Payments payments={payments} /> : null}
          <Text className="mt-4 text-center text-xs text-mp-muted">
            Abierta {formatDateTime(account.createdAt)}
            {account.closedAt
              ? ` · Cerrada ${formatDateTime(account.closedAt)}`
              : ''}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SheetModal>
  );
}
