import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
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
} from '@/features/waiter/components/WaiterUI';
import { advanceOrder } from '@/features/waiter/hooks/tableOperations';
import useKitchenOrders from '@/features/waiter/hooks/useKitchenOrders';
import useWaiterActions from '@/features/waiter/hooks/useWaiterActions';
import palette from '@/shared/theme/palette.json';

const GROUPS = [
  { key: 'toConfirm', title: 'Por confirmar' },
  { key: 'inKitchen', title: 'En cocina' },
  { key: 'ready', title: 'Listos' },
];

function SectionHeader({ title, count }) {
  return (
    <View
      accessibilityRole="header"
      className="flex-row items-center bg-mp-cream px-4 py-2"
    >
      <Text className="text-sm font-bold uppercase tracking-wide text-mp-ink">
        {title}
      </Text>
      <Text className="ml-2 text-sm font-bold text-mp-muted">{count}</Text>
    </View>
  );
}

function KitchenTicket({ ticket, actions, onOpenTable }) {
  return (
    <View className="px-4">
      <OrderTicket
        order={ticket}
        heading={ticket.heading}
        onPressHeading={ticket.tableId ? () => onOpenTable(ticket) : undefined}
      >
        {ticket.next ? (
          <ButtonRow>
            <Button
              label={ticket.next.label}
              busy={actions.busyId === ticket.id}
              disabled={actions.isBusy}
              onPress={() => actions.run(ticket.id, () => advanceOrder(ticket))}
            />
          </ButtonRow>
        ) : null}
      </OrderTicket>
    </View>
  );
}

function LoadingState({ error, onRetry }) {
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
            <Button label="Reintentar" tone="secondary" onPress={onRetry} />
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

export default function KitchenOrdersScreen() {
  const router = useRouter();
  const { groups, error, reload } = useKitchenOrders();
  const actions = useWaiterActions(reload);
  const [refreshing, setRefreshing] = useState(false);

  if (!groups) return <LoadingState error={error} onRetry={reload} />;

  const banner =
    actions.message ?? (error ? { tone: 'error', text: error } : null);
  const sections = GROUPS.map((group) => ({
    ...group,
    data: groups[group.key],
  })).filter((section) => section.data.length);
  const openTable = (ticket) =>
    router.push({
      pathname: '/waiter/table/[tableId]',
      params: { tableId: ticket.tableId, code: ticket.tableCode },
    });

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <MessageBanner
        message={banner}
        onRetry={actions.retry}
        busy={actions.isBusy}
      />
      <SectionList
        sections={sections}
        keyExtractor={(ticket) => ticket.id}
        stickySectionHeadersEnabled
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: 32 }}
        renderSectionHeader={({ section }) => (
          <SectionHeader title={section.title} count={section.data.length} />
        )}
        renderItem={({ item }) => (
          <KitchenTicket
            ticket={item}
            actions={actions}
            onOpenTable={openTable}
          />
        )}
        ListEmptyComponent={
          <Text className="mt-8 text-center text-base text-mp-ink">
            No hay comandas pendientes.
          </Text>
        }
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
      />
    </SafeAreaView>
  );
}
