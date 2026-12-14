import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AdminShell from '@/features/admin/components/AdminShell';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import OrderRow, { whoFor } from '@/features/admin/components/orders/OrderRow';
import OrderSheet from '@/features/admin/components/orders/OrderSheet';
import PendingDeliveryRequests from '@/features/admin/components/orders/PendingDeliveryRequests';
import {
  ORDER_MODALITY_FILTERS,
  statusFiltersFor,
} from '@/features/admin/data/ordersBoardMapper';
import useAdminOrdersBoard from '@/features/admin/hooks/useAdminOrdersBoard';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';
import { getCurrentUser } from '@/shared/session/sessionStore';
import palette from '@/shared/theme/palette.json';

const MINUTE_MS = 60_000;
const isModality = (value) =>
  ORDER_MODALITY_FILTERS.some((filter) => filter.value === value);
const isStatus = (modality, value) =>
  statusFiltersFor(modality).some((filter) => filter.value === value);

// Re-renders every minute so "hace 5 min" stays true between polls.
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function OrderList({ board, now, onSelect }) {
  if (board.loading && !board.orders.length) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm text-mp-muted">Cargando pedidos…</Text>
      </View>
    );
  }
  if (board.error && !board.orders.length) {
    return (
      <View className="rounded-2xl bg-white p-4">
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
          {board.error}
        </Text>
        <Button onPress={() => void board.reload()}>Reintentar</Button>
      </View>
    );
  }
  if (board.noDay)
    return (
      <Text className="rounded-2xl bg-white p-4 text-base text-mp-muted">
        Abre la jornada en Inicio para recibir pedidos.
      </Text>
    );
  if (!board.orders.length)
    return (
      <Text className="rounded-2xl bg-white p-4 text-base text-mp-muted">
        No hay pedidos con este filtro.
      </Text>
    );
  return (
    <>
      {board.orders.map((order) => (
        <OrderRow
          key={order.id}
          order={order}
          board={board}
          now={now}
          onPress={() => onSelect(order)}
        />
      ))}
      {board.total > board.orders.length ? (
        <Text className="text-center text-sm text-mp-muted">
          Se muestran los {board.orders.length} más recientes de {board.total}.
          Usa los filtros para ver el resto.
        </Text>
      ) : null}
    </>
  );
}

export default function OrdersScreen() {
  const params = useLocalSearchParams();
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const [modality, setModality] = useState(
    isModality(params.modality) ? params.modality : 'all',
  );
  const [status, setStatus] = useState(
    isStatus('all', params.status) ? params.status : '',
  );
  const [selected, setSelected] = useState(null);
  // Cleared params come back as '', which must mean today, not an empty day id.
  const pastDayId = params.dayId ? String(params.dayId) : undefined;
  const board = useAdminOrdersBoard(permissions, {
    modality,
    status,
    pastDayId,
  });
  const now = useNow();

  // Links from Inicio ("3 domicilios por aprobar") change the filters of an already open tab.
  useEffect(() => {
    if (isModality(params.modality)) setModality(params.modality);
    if (isStatus('all', params.status)) setStatus(params.status);
  }, [params.modality, params.status]);

  function changeModality(value) {
    setModality(value);
    if (!isStatus(value, status)) setStatus('');
  }

  return (
    <AdminShell title="Pedidos" showAdd={false}>
      {pastDayId ? (
        <View className="mb-3 flex-row items-center gap-3 rounded-xl bg-mp-mist p-3">
          <Text className="flex-1 text-sm text-mp-forest">
            Pedidos de la jornada del{' '}
            {formatBusinessDate(params.date, 'anterior')}
          </Text>
          <Button
            secondary
            onPress={() => router.setParams({ dayId: '', date: '' })}
          >
            Ver los de hoy
          </Button>
        </View>
      ) : null}
      <Chips
        items={ORDER_MODALITY_FILTERS}
        value={modality}
        onChange={changeModality}
      />
      <Chips
        items={statusFiltersFor(modality)}
        value={status}
        onChange={setStatus}
      />
      {modality === 'delivery' ? (
        <PendingDeliveryRequests permissions={permissions} />
      ) : null}
      <OrderList
        board={board}
        now={now}
        onSelect={(order) =>
          setSelected({ id: order.id, title: whoFor(order, board) })
        }
      />
      {selected ? (
        <OrderSheet
          key={selected.id}
          orderId={selected.id}
          title={selected.title}
          nameFor={board.nameFor}
          permissions={permissions}
          isPastDay={Boolean(pastDayId)}
          onClose={() => setSelected(null)}
          onChanged={() => void board.reload()}
        />
      ) : null}
    </AdminShell>
  );
}
