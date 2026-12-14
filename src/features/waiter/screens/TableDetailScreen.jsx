import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  usePathname,
  useRouter,
} from 'expo-router';
import { Plus } from 'lucide-react-native';
import TableBill from '@/features/waiter/components/TableBill';
import TableOrders from '@/features/waiter/components/TableOrders';
import TableRequests from '@/features/waiter/components/TableRequests';
import {
  Button,
  ButtonRow,
  Card,
  MessageBanner,
} from '@/features/waiter/components/WaiterUI';
import useTableDetail from '@/features/waiter/hooks/useTableDetail';
import useWaiterActions from '@/features/waiter/hooks/useWaiterActions';
import { takeNotice } from '@/features/waiter/hooks/waiterNotice';
import palette from '@/shared/theme/palette.json';
import HeaderButton from '@/shared/ui/HeaderButton';


function hasContent(detail) {
  return [
    detail.requests,
    detail.newOrders,
    detail.activeOrders,
    detail.accounts,
    detail.transfers,
  ].some((list) => list.length > 0);
}

// Only one message on screen: the last action first, then load problems.
function currentBanner(actions, detail, error, extrasError) {
  if (actions.message) return actions.message;
  if (detail && error) return { tone: 'error', text: error };
  if (extrasError) return { tone: 'error', text: extrasError };
  return null;
}

function TableBody({ detail, actions, form, setForm, onEdit }) {
  if (detail.isFree) {
    return (
      <Card>
        <Text className="text-lg font-bold text-mp-forest">Mesa libre</Text>
        <Text className="mt-1 text-base text-mp-ink">
          Cuando un cliente pida ingresar, su solicitud aparecerá aquí.
        </Text>
      </Card>
    );
  }
  const shared = { actions, form, setForm, onEdit };
  return (
    <>
      <TableRequests requests={detail.requests} {...shared} />
      <TableOrders
        title="Pedidos nuevos"
        orders={detail.newOrders}
        {...shared}
      />
      <TableOrders
        title="Pedidos en curso"
        orders={detail.activeOrders}
        {...shared}
      />
      <TableBill detail={detail} {...shared} />
      {hasContent(detail) ? null : (
        <Card>
          <Text className="text-base text-mp-ink">
            Sin pendientes en esta mesa.
          </Text>
        </Card>
      )}
    </>
  );
}

export default function TableDetailScreen() {
  const { tableId, code } = useLocalSearchParams();
  // The composer sits next to this screen, for the waiter and for the admin alike.
  const composerPath = `${usePathname()}/order`;
  const router = useRouter();
  const { detail, error, extrasError, reload } = useTableDetail(tableId);
  const actions = useWaiterActions(reload);
  const { showMessage } = actions;
  const [form, setForm] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const notice = takeNotice();
      if (notice) showMessage({ tone: 'success', text: notice });
    }, [showMessage]),
  );

  const title = `Mesa ${detail?.tableCode ?? code ?? ''}`.trim();
  const canAdd = Boolean(
    detail && !detail.isFree && detail.approvedParticipants.length,
  );
  const openComposer = (orderId) =>
    router.push({
      pathname: composerPath,
      params: orderId ? { tableId, orderId } : { tableId },
    });

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <Stack.Screen
        options={{
          title,
          headerRight: canAdd
            ? () => (
                <HeaderButton
                  Icon={Plus}
                  label="Agregar a la mesa"
                  disabled={actions.isBusy}
                  onPress={() => openComposer()}
                />
              )
            : undefined,
        }}
      />
      <MessageBanner
        message={currentBanner(actions, detail, error, extrasError)}
        onRetry={actions.retry}
        busy={actions.isBusy}
      />
      {detail ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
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
          <TableBody
            detail={detail}
            actions={actions}
            form={form}
            setForm={setForm}
            onEdit={(order) => openComposer(order.id)}
          />
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center px-6">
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
              accessibilityLabel="Cargando la mesa"
              color={palette.green}
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
