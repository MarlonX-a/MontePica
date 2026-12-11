import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import OrderTicket from '@/features/waiter/components/OrderTicket';
import {
  Button,
  ButtonRow,
  MessageBanner,
  Section,
} from '@/features/waiter/components/WaiterUI';
import { advanceOrder } from '@/features/waiter/hooks/tableOperations';
import useKitchenOrders from '@/features/waiter/hooks/useKitchenOrders';
import useWaiterActions from '@/features/waiter/hooks/useWaiterActions';
import palette from '@/shared/theme/palette.json';

const GROUPS = [
  { key: 'toConfirm', title: 'Por confirmar' },
  { key: 'inKitchen', title: 'En cocina' },
  { key: 'ready', title: 'Listos para entregar' },
];

function KitchenTicket({ ticket, actions, onOpenTable }) {
  return (
    <OrderTicket order={ticket} heading={ticket.heading}>
      <ButtonRow>
        {ticket.tableId ? (
          <Button
            label="Ver mesa"
            tone="secondary"
            onPress={() => onOpenTable(ticket)}
          />
        ) : null}
        {ticket.next ? (
          <Button
            label={ticket.next.label}
            busy={actions.busyId === ticket.id}
            disabled={actions.isBusy}
            onPress={() => actions.run(ticket.id, () => advanceOrder(ticket))}
          />
        ) : null}
      </ButtonRow>
    </OrderTicket>
  );
}

export default function KitchenOrdersScreen() {
  const router = useRouter();
  const { groups, error, reload } = useKitchenOrders();
  const actions = useWaiterActions(reload);
  const [refreshing, setRefreshing] = useState(false);
  const banner =
    actions.message ??
    (error && groups ? { tone: 'error', text: error } : null);
  const isEmpty = groups && GROUPS.every((group) => !groups[group.key].length);
  const openTable = (ticket) =>
    router.push({
      pathname: '/waiter/table/[tableId]',
      params: { tableId: ticket.tableId, code: ticket.tableCode },
    });

  if (!groups) {
    return (
      <View className="flex-1 items-center justify-center bg-mp-cream px-6">
        {error ? (
          <>
            <Text
              accessibilityRole="alert"
              className="mb-2 text-center text-base text-mp-ink"
            >
              {error}
            </Text>
            <ButtonRow>
              <Button label="Reintentar" tone="secondary" onPress={reload} />
            </ButtonRow>
          </>
        ) : (
          <ActivityIndicator
            accessibilityLabel="Cargando comandas"
            color={palette.green}
          />
        )}
      </View>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <MessageBanner
        message={banner}
        onRetry={actions.retry}
        busy={actions.isBusy}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.green}
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }
      >
        {isEmpty ? (
          <Text className="mt-8 text-center text-base text-mp-ink">
            No hay comandas pendientes.
          </Text>
        ) : null}
        {GROUPS.map((group) =>
          groups[group.key].length ? (
            <Section
              key={group.key}
              title={group.title}
              count={groups[group.key].length}
            >
              {groups[group.key].map((ticket) => (
                <KitchenTicket
                  key={ticket.id}
                  ticket={ticket}
                  actions={actions}
                  onOpenTable={openTable}
                />
              ))}
            </Section>
          ) : null,
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
