import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshCw } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';
import useClientRewards from '@/features/client/hooks/useClientRewards';
import useClientRedemptions from '@/features/client/hooks/useClientRedemptions';
import { formatDateTime } from '@/shared/format/formatDateTime';

const movementFilters = [
  { value: '', label: 'Todos' },
  { value: 'earn', label: 'Ganados' },
  { value: 'refundAdjustment', label: 'Ajustes' },
  { value: 'redeem', label: 'Canjes' },
  { value: 'redemptionReturn', label: 'Devoluciones' },
];

function movementLabel(type) {
  return {
    earn: 'Puntos ganados', refundAdjustment: 'Ajuste por devolución',
    redeem: 'Canje de puntos', redemptionReturn: 'Devolución de canje',
  }[type] || 'Movimiento de puntos';
}

function pointsSign(movement) {
  return movement.points < 0 ? '-' : '+';
}

function redemptionStatusLabel(status) {
  return { pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado', cancelled: 'Cancelado', expired: 'Vencido' }[status] || status;
}

function Filter({ item, selected, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected }} onPress={onPress} className={`mb-2 mr-2 min-h-[44px] justify-center rounded-full px-4 ${selected ? 'bg-mp-forest' : 'bg-mp-sand'}`}>
    <Text className={`text-xs ${selected ? 'font-semibold text-white' : 'text-mp-muted'}`}>{item.label}</Text>
  </Pressable>;
}

export default function RewardsScreen() {
  const data = useClientRewards();
  const { visitId } = useLocalSearchParams();
  const activeVisitId = typeof visitId === 'string' ? visitId : '';
  const redemptions = useClientRedemptions(activeVisitId);
  const [confirmation, setConfirmation] = useState(null);
  const movementsLastPage = Math.max(1, Math.ceil(data.movementTotal / 20));
  const rewardsLastPage = Math.max(1, Math.ceil(data.rewardsTotal / 20));

  return <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
    <ScrollView contentInsetAdjustmentBehavior="automatic" className="mx-auto w-full max-w-[620px] flex-1 px-5 pt-3" contentContainerStyle={{ paddingBottom: 24 }}>
      <Text className="mb-4 text-xs text-mp-muted">Saldo, movimientos y recompensas</Text>
      <View className="mb-3 rounded-2xl bg-mp-green p-4">
        <Text className="text-xs font-medium text-white/80">Puntos disponibles</Text>
        <Text className="mt-1 text-3xl font-bold text-white">{data.balance?.availablePoints ?? '—'}</Text>
        <Text className="mt-2 text-xs text-white/80">Saldo {data.balance?.balance ?? '—'} · Pendientes {data.balance?.pendingPoints ?? '—'} · Reservados {data.balance?.reservedPoints ?? '—'}</Text>
        {data.settings ? <Text className="mt-2 text-xs text-white/80">Programa {data.settings.enabled ? 'activo' : 'inactivo'} · {data.settings.pointsPerDollar} punto(s) por dólar</Text> : null}
      </View>
      <Pressable accessibilityRole="button" onPress={data.refresh} disabled={data.refreshing} accessibilityLabel="Actualizar puntos" className="mb-3 min-h-[44px] flex-row items-center self-end rounded-lg border border-mp-line bg-white px-3"><RefreshCw size={14} color={palette.green} style={{ marginRight: 6 }} /><Text className="text-xs font-semibold text-mp-green">{data.refreshing ? 'Actualizando…' : 'Actualizar'}</Text></Pressable>
      {data.loading ? <Text className="mb-3 rounded-2xl border border-mp-line bg-white p-4 text-xs text-mp-muted">Cargando puntos y recompensas…</Text> : null}
      {data.error ? <View className="mb-3 rounded-2xl border border-mp-line bg-white p-4"><Text accessibilityRole="alert" className="mb-2 text-xs text-mp-green">{data.error}</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar" className="min-h-[44px] justify-center" onPress={data.refresh}><Text className="text-xs font-bold text-mp-green">Reintentar</Text></Pressable></View> : null}

      <Text className="mb-2 mt-2 text-sm font-bold text-mp-forest">Recompensas disponibles</Text>
      {!data.rewards.length && !data.loading ? <View className="mb-3 rounded-2xl border border-mp-line bg-white p-4"><Text className="text-xs text-mp-muted">No hay recompensas disponibles por ahora.</Text></View> : null}
      {data.rewards.map((reward) => <View key={reward.id} className="mb-2 rounded-2xl border border-mp-line bg-white p-4">
        <View className="flex-row items-start justify-between gap-3"><View className="flex-1"><Text className="text-sm font-bold text-mp-forest">{reward.name}</Text><Text className="mt-1 text-xs text-mp-muted">{reward.productName}</Text></View><Text className="text-xs font-bold text-mp-green">{reward.pointsCost} pts</Text></View>
        {reward.description ? <Text className="mt-2 text-xs leading-5 text-mp-muted">{reward.description}</Text> : null}
        {activeVisitId ? <Pressable accessibilityRole="button" accessibilityLabel={`Solicitar canje de ${reward.name}`} disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => setConfirmation({ kind: 'request', item: reward })} className="mt-3 min-h-[44px] justify-center rounded-xl bg-mp-green px-3"><Text className="text-center text-xs font-bold text-white">Solicitar canje</Text></Pressable> : <Text className="mt-2 text-xs text-mp-muted">Escanea el QR de una mesa y confirma tu participación para solicitar esta recompensa.</Text>}
      </View>)}
      {confirmation ? <View className="mb-3 rounded-2xl border border-mp-line bg-mp-sand p-4"><Text className="text-sm font-bold text-mp-forest">{confirmation.kind === 'request' ? 'Confirmar solicitud de canje' : 'Confirmar cancelación'}</Text><Text className="mt-2 text-xs leading-5 text-mp-muted">{confirmation.kind === 'request' ? `Se reservarán ${confirmation.item.pointsCost} puntos para ${confirmation.item.name}. La solicitud requiere aprobación del personal.` : 'Se cancelará la solicitud pendiente y se liberará la reserva cuando se confirme la operación.'}</Text><View className="mt-3 flex-row justify-end gap-3"><Pressable accessibilityRole="button" accessibilityLabel="Volver" disabled={redemptions.busy} onPress={() => setConfirmation(null)} className="min-h-[44px] justify-center rounded-lg bg-white px-3"><Text className="text-xs text-mp-muted">Volver</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Confirmar" disabled={redemptions.busy} onPress={async () => { const result = await redemptions.submit(confirmation.kind, confirmation.item); if (result) { setConfirmation(null); void data.refresh(); } }} className="min-h-[44px] justify-center rounded-lg bg-mp-green px-3"><Text className="text-xs font-bold text-white">{redemptions.operation ? 'Reintentar misma operación' : 'Confirmar'}</Text></Pressable></View></View> : null}
      <Text className="mb-2 mt-3 text-sm font-bold text-mp-forest">Mis canjes</Text>
      <View className="mb-2 flex-row flex-wrap">{[['','Todos'],['pending','Pendientes'],['approved','Aprobados'],['rejected','Rechazados'],['cancelled','Cancelados'],['expired','Vencidos']].map(([value,label]) => <Filter key={value || 'all-redemptions'} item={{ label }} selected={redemptions.status === value} onPress={() => redemptions.setStatus(value)} />)}</View>
      {redemptions.error ? <View className="mb-2 rounded-xl border border-mp-line bg-white p-3"><Text accessibilityRole="alert" className="text-xs text-mp-green">{redemptions.error}</Text><View className="mt-2 flex-row gap-3"><Pressable accessibilityRole="button" accessibilityLabel="Reintentar consulta" className="min-h-[44px] justify-center" onPress={() => void redemptions.load()}><Text className="text-xs font-bold text-mp-green">Reintentar consulta</Text></Pressable>{redemptions.operation ? <Pressable accessibilityRole="button" accessibilityLabel="Consultar estado" className="min-h-[44px] justify-center" onPress={async () => { const confirmed = await redemptions.reconcile(); if (confirmed) void data.refresh(); }}><Text className="text-xs font-bold text-mp-flag">Consultar estado</Text></Pressable> : null}</View></View> : null}
      {redemptions.operation ? <View className="mb-2 rounded-xl bg-mp-sand p-3"><Text className="text-xs text-mp-muted">Hay una operación cuyo resultado no se confirmó. Conservamos su clave y datos.</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar el mismo envío" disabled={redemptions.busy} onPress={async () => { const target = redemptions.operation.kind === 'cancel' ? { id: redemptions.operation.redemptionId } : { id: redemptions.operation.rewardId }; const result = await redemptions.submit(redemptions.operation.kind, target); if (result) { setConfirmation(null); void data.refresh(); } }} className="mt-2 min-h-[44px] justify-center"><Text className="text-xs font-bold text-mp-green">Reintentar el mismo envío</Text></Pressable></View> : null}
      {redemptions.loading ? <Text className="mb-2 text-xs text-mp-muted">Cargando canjes…</Text> : null}
      {redemptions.items.map((redemption) => <View key={redemption.id} className="mb-2 rounded-xl border border-mp-line bg-white p-3"><Text className="text-xs font-bold text-mp-forest">{redemption.rewardName} · {redemptionStatusLabel(redemption.status)}</Text><Text className="mt-1 text-xs text-mp-muted">{redemption.pointsCost} puntos · {formatDateTime(redemption.createdAt)} · vence {formatDateTime(redemption.expiresAt)}</Text>{redemption.reason ? <Text className="mt-1 text-xs text-mp-green">{redemption.reason}</Text> : null}{redemption.status === 'pending' ? <Pressable accessibilityRole="button" accessibilityLabel="Cancelar canje" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => setConfirmation({ kind: 'cancel', item: redemption })} className="mt-2 min-h-[44px] justify-center self-start rounded-lg bg-mp-sand px-3"><Text className="text-xs font-semibold text-mp-green">Cancelar canje</Text></Pressable> : null}</View>)}
      {!redemptions.items.length && !redemptions.loading && !redemptions.error ? <Text className="mb-2 text-xs text-mp-muted">No hay canjes para este filtro.</Text> : null}
      {Math.ceil(redemptions.total / redemptions.pageSize) > 1 ? <View className="mb-3 flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Página anterior" className="min-h-11 justify-center" disabled={redemptions.page <= 1} onPress={() => redemptions.setPage(redemptions.page - 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{redemptions.page} / {Math.ceil(redemptions.total / redemptions.pageSize)}</Text><Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" className="min-h-11 justify-center" disabled={redemptions.page >= Math.ceil(redemptions.total / redemptions.pageSize)} onPress={() => redemptions.setPage(redemptions.page + 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
      {rewardsLastPage > 1 ? <View className="mb-4 flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Página anterior" className="min-h-11 justify-center" disabled={data.rewardPage <= 1} onPress={() => data.setRewardPage(data.rewardPage - 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{data.rewardPage} / {rewardsLastPage}</Text><Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" className="min-h-11 justify-center" disabled={data.rewardPage >= rewardsLastPage} onPress={() => data.setRewardPage(data.rewardPage + 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}

      <Text className="mb-2 mt-2 text-sm font-bold text-mp-forest">Movimientos</Text>
      <View className="mb-2 flex-row flex-wrap">{movementFilters.map((item) => <Filter key={item.value || 'all'} item={item} selected={data.movementType === item.value} onPress={() => data.setMovementType(item.value)} />)}</View>
      {data.movementError ? <View className="rounded-2xl border border-mp-line bg-white p-4"><Text accessibilityRole="alert" className="mb-2 text-xs text-mp-green">{data.movementError}</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar" className="min-h-[44px] justify-center" onPress={() => data.reloadMovements()}><Text className="text-xs font-bold text-mp-green">Reintentar</Text></Pressable></View> : null}
      {!data.movements.length && !data.movementError ? <View className="mb-3 rounded-2xl border border-mp-line bg-white p-4"><Text className="text-xs text-mp-muted">Todavía no hay movimientos para este filtro.</Text></View> : null}
      {data.movements.map((movement) => <View key={movement.id} className="mb-2 flex-row items-center justify-between rounded-xl border border-mp-line bg-white px-3 py-3"><View className="flex-1"><Text className="text-xs font-semibold text-mp-forest">{movementLabel(movement.type)}</Text><Text className="mt-1 text-xs text-mp-muted">{formatDateTime(movement.createdAt)}</Text></View><Text className={`text-sm font-bold ${movement.points < 0 ? 'text-mp-green' : 'text-mp-flag'}`}>{pointsSign(movement)}{Math.abs(movement.points)} pts</Text></View>)}
      {movementsLastPage > 1 ? <View className="mb-6 flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Página anterior" className="min-h-11 justify-center" disabled={data.movementPage <= 1} onPress={() => data.setMovementPage(data.movementPage - 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{data.movementPage} / {movementsLastPage}</Text><Pressable accessibilityRole="button" accessibilityLabel="Página siguiente" className="min-h-11 justify-center" disabled={data.movementPage >= movementsLastPage} onPress={() => data.setMovementPage(data.movementPage + 1)}><Text className="px-2 py-3 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
      <View className="mb-5 rounded-xl bg-mp-sand p-3"><Text className="text-xs leading-4 text-mp-muted">Los puntos y canjes se mantienen actualizados. La aprobación genera un pedido de salón.</Text></View>
    </ScrollView>
  </SafeAreaView>;
}
