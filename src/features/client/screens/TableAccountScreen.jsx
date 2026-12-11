import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banknote, CircleCheck, Landmark } from 'lucide-react-native';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import OrderPayments from '@/features/client/components/OrderPayments';
import OrderSummary from '@/features/client/components/OrderSummary';
import TransferReceiptPanel from '@/features/client/components/TransferReceiptPanel';
import { summarizeTableAccount } from '@/features/client/data/tableAccount';
import useParticipation from '@/features/client/hooks/useParticipation';
import useTableAccount from '@/features/client/hooks/useTableAccount';
import { logoutUser } from '@/shared/api/apiClient';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const firstParam = (value) => (Array.isArray(value) ? value[0] : value);
const METHODS = [
  { value: 'cash', label: 'Efectivo', Icon: Banknote },
  { value: 'transfer', label: 'Transferencia', Icon: Landmark },
];

function Totals({ summary }) {
  const money = (cents) => formatMoney(cents, summary.currency);
  return (
    <View className="rounded-2xl bg-white p-4">
      <View className="flex-row justify-between">
        <Text className="text-base text-mp-muted">Total consumido</Text>
        <Text className="text-base text-mp-forest">
          {money(summary.totalCents)}
        </Text>
      </View>
      <View className="mt-2 flex-row justify-between">
        <Text className="text-base text-mp-muted">Pagado</Text>
        <Text className="text-base text-mp-forest">
          {money(summary.paidCents)}
        </Text>
      </View>
      <View className="mt-3 flex-row items-center justify-between border-t border-mp-line pt-3">
        <Text className="text-lg font-bold text-mp-forest">Por pagar</Text>
        <Text className="text-2xl font-bold text-mp-green">
          {money(summary.pendingCents)}
        </Text>
      </View>
    </View>
  );
}

function MethodPicker({ method, onChange }) {
  return (
    <View
      accessibilityRole="radiogroup"
      className="flex-row"
      style={{ gap: 10 }}
    >
      {METHODS.map(({ value, label, Icon }) => {
        const selected = method === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(value)}
            className={`min-h-[72px] flex-1 items-center justify-center rounded-2xl ${selected ? 'bg-mp-forest' : 'border border-mp-line bg-white'}`}
          >
            <Icon size={22} color={selected ? palette.white : palette.green} />
            <Text
              className={`mt-1 text-base ${selected ? 'font-bold text-white' : 'text-mp-forest'}`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function TransferStep({ account, orders, onUpdated }) {
  const settlementId = account.pendingSettlement?.id;
  const order = orders.find((entry) => entry.settlement?.id === settlementId);
  if (!settlementId || !order) {
    return (
      <View className="flex-row items-center rounded-2xl bg-mp-mist p-4">
        <ActivityIndicator color={palette.green} />
        <Text className="ml-3 flex-1 text-base text-mp-forest">
          El mesero está preparando tu cuenta. En un momento podrás subir el
          comprobante.
        </Text>
      </View>
    );
  }
  return (
    <TransferReceiptPanel
      key={settlementId}
      order={order}
      onUpdated={onUpdated}
    />
  );
}

function confirmLeave(onConfirm) {
  const title = '¿Salir de la mesa?';
  const message = 'Ya no podrás pedir desde esta mesa en esta visita.';
  if (Platform.OS === 'web') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Quedarme', style: 'cancel' },
    { text: 'Salir', onPress: onConfirm },
  ]);
}

function PaymentStep({ summary, account, orders, refresh }) {
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState(null);
  if (!paying) {
    return (
      <ActionButton
        label={`Pagar · ${formatMoney(summary.pendingCents, summary.currency)}`}
        onPress={() => setPaying(true)}
      />
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Text className="text-lg font-bold text-mp-forest">
        ¿Cómo vas a pagar?
      </Text>
      <MethodPicker method={method} onChange={setMethod} />
      {method === 'cash' ? (
        <View className="rounded-2xl bg-mp-mist p-4">
          <Text className="text-base font-semibold text-mp-forest">
            El mesero va a cobrarte{' '}
            {formatMoney(summary.pendingCents, summary.currency)}.
          </Text>
          <Text className="mt-1 text-sm text-mp-muted">
            Esta pantalla se actualizará cuando registre el pago.
          </Text>
        </View>
      ) : null}
      {method === 'transfer' ? (
        <TransferStep
          account={account}
          orders={orders}
          onUpdated={() => void refresh()}
        />
      ) : null}
    </View>
  );
}

function PaidStep({ participantId }) {
  const { participant, leaving, error, leave } =
    useParticipation(participantId);
  const canLeave = participant?.status === 'approved';
  const leaveTable = async () => {
    if (await leave()) {
      if (router.canDismiss()) router.dismissAll();
      router.navigate('/home');
    }
  };
  return (
    <View style={{ gap: 12 }}>
      <View className="flex-row items-center rounded-2xl bg-mp-mist p-4">
        <CircleCheck size={24} color={palette.flag} />
        <Text
          accessibilityLiveRegion="polite"
          className="ml-3 text-lg font-bold text-mp-forest"
        >
          Cuenta pagada. ¡Gracias!
        </Text>
      </View>
      {error ? <FailureMessage message={error} /> : null}
      {canLeave ? (
        <ActionButton
          label="Salir de la mesa"
          busy={leaving}
          onPress={() => confirmLeave(() => void leaveTable())}
        />
      ) : null}
    </View>
  );
}

function PrimaryStep({ model, summary }) {
  const { account, orders } = model;
  if (account.modality !== 'local') return null;
  switch (summary.stage) {
    case 'open':
      return (
        <ActionButton
          label="Pedir la cuenta"
          busy={model.requesting}
          onPress={() => void model.requestBill()}
        />
      );
    case 'billRequested':
    case 'settlementReady':
      return (
        <>
          <Text className="text-base text-mp-forest">
            Pediste la cuenta. El mesero ya fue avisado.
          </Text>
          <PaymentStep
            summary={summary}
            account={account}
            orders={orders}
            refresh={model.refresh}
          />
        </>
      );
    case 'paid':
      return <PaidStep participantId={account.participantId} />;
    default:
      return null;
  }
}

export default function TableAccountScreen() {
  const params = useLocalSearchParams();
  const accountId = firstParam(params.id);
  const model = useTableAccount(accountId);
  const { account, orders } = model;

  if (!account) {
    return (
      <SafeAreaView
        edges={['left', 'right', 'bottom']}
        className="flex-1 justify-center bg-mp-cream px-5"
      >
        {model.error ? (
          <FailureMessage
            message={model.error}
            actionLabel={
              model.errorStatus === 401
                ? 'Volver a iniciar sesión'
                : 'Reintentar'
            }
            onAction={
              model.errorStatus === 401
                ? () => void logoutUser()
                : () => void model.refresh()
            }
          />
        ) : (
          <ActivityIndicator color={palette.green} />
        )}
      </SafeAreaView>
    );
  }

  const summary = summarizeTableAccount(account);
  const ordersById = new Map(orders.map((order) => [order.id, order]));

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
        <Totals summary={summary} />
        {model.billError ? <FailureMessage message={model.billError} /> : null}
        <PrimaryStep model={model} summary={summary} />
        {summary.stage === 'empty' ? (
          <Text className="text-base text-mp-muted">
            Aún no tienes pedidos en esta cuenta.
          </Text>
        ) : null}
        {summary.orders.map((entry, index) => {
          const order = ordersById.get(entry.orderId);
          return (
            <Pressable
              key={entry.orderId}
              accessibilityRole="button"
              accessibilityLabel={`Ver seguimiento del pedido ${index + 1}`}
              onPress={() =>
                router.push({
                  pathname: '/order/[id]',
                  params: {
                    id: entry.orderId,
                    ...(params.table
                      ? { table: firstParam(params.table) }
                      : {}),
                  },
                })
              }
              className="active:opacity-80"
            >
              <OrderSummary
                title={`Pedido ${index + 1}`}
                order={{
                  status: entry.status,
                  currency: summary.currency,
                  items: entry.items,
                  totalCents: entry.totalCents,
                  createdByStaff: order?.createdByStaff,
                }}
              />
            </Pressable>
          );
        })}
        <OrderPayments account={account} payments={model.payments} />
      </ScrollView>
    </SafeAreaView>
  );
}
