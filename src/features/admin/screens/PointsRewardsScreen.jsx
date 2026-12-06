import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import { Badge, Button, Empty } from '@/features/admin/components/AdminUI';
import { getCurrentUser } from '@/shared/session/sessionStore';
import useAdminPointsRewards from '@/features/admin/hooks/useAdminPointsRewards';
import useAdminRedemptions from '@/features/admin/hooks/useAdminRedemptions';
import palette from '@/shared/theme/palette.json';
import { formatDateTime } from '@/shared/format/formatDateTime';

const movementNames = { earn: 'Ganados', refundAdjustment: 'Ajuste', redeem: 'Canje', redemptionReturn: 'Devolución' };
const redemptionStatuses = { pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado', cancelled: 'Cancelado', expired: 'Vencido' };
const panel = 'mb-3 rounded-2xl border border-mp-line bg-white p-4';
const input = 'mb-3 min-h-11 rounded-xl border border-mp-line bg-mp-cream px-3 py-2 text-xs text-mp-forest';

function SectionTitle({ children, detail }) {
  return <View className="mb-3"><Text className="text-base font-bold text-mp-forest">{children}</Text>{detail ? <Text className="mt-1 text-xs text-mp-muted">{detail}</Text> : null}</View>;
}

function RewardEditor({ item, products, onClose, onSave, onConflict, saving, pendingOperation }) {
  const retrying = Boolean(pendingOperation);
  const pendingValues = pendingOperation?.body || {};
  const [values, setValues] = useState({
    name: pendingValues.name ?? item?.name ?? '', description: pendingValues.description ?? item?.description ?? '', productId: pendingValues.productId ?? item?.productId ?? products[0]?.id ?? '',
    pointsCost: String(pendingValues.pointsCost ?? item?.pointsCost ?? ''), active: pendingValues.active ?? item?.active ?? true, sortOrder: String(pendingValues.sortOrder ?? item?.sortOrder ?? 0),
  });
  const [error, setError] = useState('');
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  async function save() {
    const result = await onSave({ item, values });
    if (!result) onClose();
    else if (result.conflict) { onConflict(result.latest); setError(result.message); }
    else setError(result);
  }
  return <Modal visible transparent animationType="fade" onRequestClose={saving ? undefined : onClose}>
    <View className="flex-1 justify-center bg-black/40 px-4 py-6">
      <View className="max-h-[90%] w-full max-w-[480px] self-center rounded-3xl bg-mp-cream p-5">
        <View className="mb-3 flex-row items-center justify-between"><Text accessibilityRole="header" className="text-lg font-bold text-mp-forest">{item ? 'Editar recompensa' : 'Nueva recompensa'}</Text><Pressable disabled={saving} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar ventana" className="h-11 w-11 items-center justify-center rounded-full bg-white"><X size={22} color={palette.green} /></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text className="mb-1 text-xs text-mp-ink">Nombre</Text><TextInput accessibilityLabel="Nombre de recompensa" editable={!retrying} maxLength={160} value={values.name} onChangeText={(v) => change('name', v)} className={input} />
          <Text className="mb-1 text-xs text-mp-ink">Descripción (opcional, máximo 500)</Text><TextInput accessibilityLabel="Descripción de recompensa" editable={!retrying} multiline maxLength={500} value={values.description} onChangeText={(v) => change('description', v)} className={`${input} min-h-20`} />
          {!item ? <><Text className="mb-2 text-xs text-mp-ink">Producto</Text>{products.map((product) => <Pressable accessibilityRole="button" accessibilityLabel={`Elegir ${product.name}`} key={product.id} disabled={retrying} onPress={() => change('productId', product.id)} className={`mb-2 rounded-xl border p-3 ${values.productId === product.id ? 'border-mp-green bg-mp-mist' : 'border-mp-line bg-white'}`}><Text className="text-xs font-semibold text-mp-forest">{product.name}</Text><Text className="mt-1 text-xs text-mp-muted">{product.sku}</Text></Pressable>)}</> : <View className="mb-3 rounded-xl bg-mp-sand p-3"><Text className="text-xs text-mp-muted">Producto asociado: {item.productName}. El producto no se puede cambiar al editar.</Text></View>}
          <Text className="mb-1 text-xs text-mp-ink">Costo en puntos</Text><TextInput accessibilityLabel="Costo en puntos" editable={!retrying} keyboardType="number-pad" value={values.pointsCost} onChangeText={(v) => change('pointsCost', v)} className={input} />
          <Text className="mb-1 text-xs text-mp-ink">Orden</Text><TextInput accessibilityLabel="Orden de visualización" editable={!retrying} keyboardType="number-pad" value={values.sortOrder} onChangeText={(v) => change('sortOrder', v)} className={input} />
          <View className="mb-3 flex-row items-center justify-between rounded-xl bg-white px-3 py-2"><Text className="text-xs text-mp-ink">Recompensa activa</Text><Switch disabled={retrying} value={values.active} onValueChange={(v) => change('active', v)} /></View>
          {error ? <Text accessibilityRole="alert" className="mb-3 text-xs text-mp-green">{error}</Text> : null}
          {retrying ? <Text className="mb-3 text-xs text-mp-olive">El envío anterior quedó incierto. Reintenta sin cambiar los datos para conservar su clave.</Text> : null}
          <Button disabled={saving} onPress={save}>{saving ? 'Guardando…' : retrying ? 'Reintentar el mismo envío' : item ? 'Guardar cambios' : 'Crear recompensa'}</Button>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

export default function PointsRewardsScreen() {
  const { clientId: requestedClientId } = useLocalSearchParams();
  const permissions = getCurrentUser()?.permissions || [];
  const data = useAdminPointsRewards(permissions, typeof requestedClientId === 'string' ? requestedClientId : '');
  const programEnabled = Boolean(data.settingsDraft?.enabled ?? data.settings?.enabled);
  const [lookupDraft, setLookupDraft] = useState(typeof requestedClientId === 'string' ? requestedClientId : '');
  const [editor, setEditor] = useState(null);
  const [searchDraft, setSearchDraft] = useState('');
  const [pointsConfirm, setPointsConfirm] = useState(false);
  const [rejecting, setRejecting] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const canReadRedemptions = permissions.includes('redemptions.read');
  const canManageRedemptions = permissions.includes('redemptions.manage');
  const redemptions = useAdminRedemptions(canReadRedemptions);
  const rewardPages = Math.max(1, Math.ceil(data.rewardTotal / 20));
  const clientPages = Math.max(1, Math.ceil(data.clientMovementTotal / 20));

  useEffect(() => {
    if (typeof requestedClientId === 'string' && requestedClientId) {
      setLookupDraft(requestedClientId);
      void data.lookupClient(requestedClientId);
    }
  // Only initialize the selected user when navigation provides one.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedClientId]);

  const lookup = async (id = lookupDraft, page = 1) => {
    setLookupDraft(id);
    await data.lookupClient(id, page);
  };

  return <AdminShell title="Puntos y recompensas" subtitle="Programa de fidelización" showAdd={false}>
    {data.error ? <View className={panel}><Text accessibilityRole="alert" className="mb-2 text-xs text-mp-green">{data.error}</Text><Button onPress={data.refresh}>Reintentar</Button></View> : null}
    {data.loading ? <View className={panel}><Text className="text-xs text-mp-muted">Cargando información del programa…</Text></View> : null}

    {data.permissions.canReadPoints || data.permissions.canConfigurePoints ? <View className={panel}>
      <SectionTitle detail="Los pagos confirmados generan movimientos de acuerdo con esta tasa.">Programa de puntos</SectionTitle>
      {!data.settings ? <Text className="text-xs text-mp-muted">No se pudo consultar la configuración.</Text> : <>
        <View className="mb-3 flex-row items-center justify-between rounded-xl bg-mp-cream px-3 py-2"><Text className="text-xs font-semibold text-mp-forest">{programEnabled ? 'Programa activo' : 'Programa pausado'}</Text><Switch accessibilityLabel={programEnabled ? 'Programa activo' : 'Programa pausado'} disabled={!data.permissions.canConfigurePoints || Boolean(data.settingsOperation && !pointsConfirm)} value={programEnabled} onValueChange={(value) => data.setSettingsDraft((current) => ({ ...current, enabled: value }))} /></View>
        <Text className="mb-1 text-xs text-mp-ink">Puntos por dólar (entero de 1 a 1000)</Text><TextInput accessibilityLabel="Puntos por dólar" editable={data.permissions.canConfigurePoints && (!data.settingsOperation || pointsConfirm)} keyboardType="number-pad" value={data.settingsDraft?.pointsPerDollar || ''} onChangeText={(value) => data.setSettingsDraft((current) => ({ ...current, pointsPerDollar: value }))} className={input} />
        {data.settingsError ? <Text accessibilityRole="alert" className="mb-2 text-xs text-mp-green">{data.settingsError}</Text> : null}
        {data.settingsNotice ? <Text className="mb-2 text-xs text-mp-flag">{data.settingsNotice}</Text> : null}
        {data.settingsOperation && !pointsConfirm ? <View className="mb-2 rounded-xl bg-mp-sand p-3"><Text className="mb-2 text-xs text-mp-muted">El resultado quedó incierto. Reintenta con la misma clave o descarta solo después de confirmar el estado con el equipo.</Text><Button disabled={data.settingsBusy} onPress={data.retrySettings}>Reintentar configuración</Button></View> : null}
        {data.permissions.canConfigurePoints && !data.settingsOperation ? <Button onPress={async () => { await data.prepareSettings(); setPointsConfirm(true); }}>Guardar configuración</Button> : null}
        {pointsConfirm && data.settingsOperation ? <View className="mt-3 rounded-xl bg-mp-sand p-3"><Text className="mb-2 text-xs text-mp-ink">¿Confirmas aplicar la nueva tasa y el estado del programa? La configuración crea una versión nueva y afecta los cálculos futuros.</Text><View className="flex-row gap-2"><View className="flex-1"><Button disabled={data.settingsBusy} onPress={async () => { await data.confirmSettings(); setPointsConfirm(false); }}>Confirmar</Button></View><Pressable accessibilityRole="button" accessibilityLabel="Cancelar" disabled={data.settingsBusy} onPress={() => { setPointsConfirm(false); data.cancelSettingsPreparation(); }} className="min-h-11 justify-center rounded-xl bg-white px-4"><Text className="text-xs text-mp-green">Cancelar</Text></Pressable></View></View> : null}
      </>}
    </View> : null}

    {data.permissions.canReadPoints ? <View className={panel}>
      <SectionTitle detail="Consulta el saldo y el historial con el código del cliente.">Puntos por cliente</SectionTitle>
      <TextInput accessibilityLabel="Código del cliente" autoCapitalize="none" value={lookupDraft} onChangeText={setLookupDraft} placeholder="Código del cliente" className={input} />
      <Button disabled={data.clientLoading} onPress={() => lookup()}>{data.clientLoading ? 'Consultando…' : 'Consultar puntos'}</Button>
      {data.clientError ? <Text accessibilityRole="alert" className="mt-2 text-xs text-mp-green">{data.clientError}</Text> : null}
      {data.clientBalance ? <><View className="mt-3 rounded-xl bg-mp-sand p-3"><Text className="text-xs font-semibold text-mp-forest">Disponibles: {data.clientBalance.availablePoints}</Text><Text className="mt-1 text-xs text-mp-muted">Saldo {data.clientBalance.balance} · Pendientes {data.clientBalance.pendingPoints} · Reservados {data.clientBalance.reservedPoints}</Text></View>
        <Text className="mb-2 mt-3 text-xs font-bold text-mp-forest">Movimientos</Text>{data.clientMovements.map((movement) => <View key={movement.id} className="mb-2 flex-row justify-between rounded-lg bg-mp-cream p-3"><Text className="text-xs text-mp-ink">{movementNames[movement.type] || movement.type} · {formatDateTime(movement.createdAt)}</Text><Text className="text-xs font-bold text-mp-flag">{movement.points} pts</Text></View>)}
        {!data.clientMovements.length ? <Empty>No hay movimientos en esta página.</Empty> : null}
        {clientPages > 1 ? <View className="flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Anterior" className="min-h-11 justify-center" disabled={data.clientMovementPage <= 1} onPress={() => lookup(data.clientId, data.clientMovementPage - 1)}><Text className="p-2 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{data.clientMovementPage} / {clientPages}</Text><Pressable accessibilityRole="button" accessibilityLabel="Siguiente" className="min-h-11 justify-center" disabled={data.clientMovementPage >= clientPages} onPress={() => lookup(data.clientId, data.clientMovementPage + 1)}><Text className="p-2 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
      </> : null}
    </View> : null}

    {data.permissions.canReadRewards || data.permissions.canManageRewards ? <View className={panel}>
      <View className="mb-3 flex-row items-start justify-between"><SectionTitle detail="Productos vinculados a las recompensas configuradas.">Catálogo de recompensas</SectionTitle>{data.permissions.canManageRewards ? <Pressable accessibilityRole="button" disabled={!data.products.length || data.loading} onPress={() => setEditor({ pending: data.getPendingRewardWrite('new') })} accessibilityLabel="Crear recompensa" className="min-h-11 flex-row items-center rounded-xl bg-mp-green px-3"><Plus size={14} color={palette.white} /><Text className="ml-1 text-xs font-bold text-white">Crear</Text></Pressable> : null}</View>
      {data.permissions.canManageRewards && !data.products.length && !data.loading ? <Text className="mb-3 text-xs text-mp-muted">No hay productos disponibles para vincular a una recompensa.</Text> : null}
      {data.permissions.canReadRewards ? <>
      <TextInput accessibilityLabel="Buscar recompensas" value={searchDraft} onChangeText={setSearchDraft} onSubmitEditing={() => { data.setRewardSearch(searchDraft); data.setRewardPage(1); }} placeholder="Buscar recompensa" className={input} />
      {data.rewardNotice ? <View className="mb-3 rounded-xl bg-mp-mist p-3"><Text className="text-xs text-mp-flag">{data.rewardNotice}</Text><Pressable accessibilityRole="button" accessibilityLabel="Actualizar catálogo" onPress={data.refresh}><Text className="mt-2 text-xs font-bold text-mp-flag">Actualizar catálogo</Text></Pressable></View> : null}
      <View className="mb-3 flex-row gap-2">{[{ key: 'all', label: 'Todas' }, { key: 'active', label: 'Activas' }, { key: 'inactive', label: 'Inactivas' }].map((filter) => <Pressable key={filter.key} accessibilityRole="button" accessibilityLabel={`Filtrar ${filter.label}`} accessibilityState={{ selected: data.rewardActive === filter.key }} onPress={() => { data.setRewardActive(filter.key); data.setRewardPage(1); }} className={`rounded-full px-3 py-2 ${data.rewardActive === filter.key ? 'bg-mp-forest' : 'bg-mp-sand'}`}><Text className={`text-xs ${data.rewardActive === filter.key ? 'text-white' : 'text-mp-muted'}`}>{filter.label}</Text></Pressable>)}</View>
      {data.rewardDetailError ? <Text accessibilityRole="alert" className="mb-2 text-xs text-mp-green">{data.rewardDetailError}</Text> : null}
      {data.rewards.map((reward) => <View key={reward.id} className="mb-2 rounded-xl bg-mp-cream p-3"><View className="flex-row items-start justify-between"><View className="flex-1"><Text className="text-xs font-bold text-mp-forest">{reward.name}</Text><Text className="mt-1 text-xs text-mp-muted">{reward.productName} · {reward.pointsCost} pts</Text></View><Badge tone={reward.active ? 'success' : 'neutral'}>{reward.active ? 'Activa' : 'Inactiva'}</Badge></View>{reward.description ? <Text className="mt-2 text-xs text-mp-muted">{reward.description}</Text> : null}<Text className="mt-1 text-xs text-mp-muted">Posición {reward.sortOrder}</Text>{data.permissions.canManageRewards ? <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${reward.name}`} disabled={data.rewardDetailLoading} onPress={async () => { const pending = data.getPendingRewardWrite(reward.id); if (pending) { setEditor({ item: { ...reward, version: pending.body.expectedVersion }, pending }); return; } const current = await data.loadRewardForEdit(reward.id); if (current) setEditor({ item: current, pending: null }); }} className="min-h-11 justify-center mt-2 self-end rounded-lg bg-white px-3 py-2"><Text className="text-xs font-semibold text-mp-green">{data.rewardDetailLoading ? 'Consultando…' : 'Editar'}</Text></Pressable> : null}</View>)}
      {!data.rewards.length ? <Empty>Prueba actualizar la lista o cambia los filtros.</Empty> : null}
      {rewardPages > 1 ? <View className="flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Anterior" className="min-h-11 justify-center" disabled={data.rewardPage <= 1} onPress={() => data.setRewardPage(data.rewardPage - 1)}><Text className="p-2 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{data.rewardPage} / {rewardPages} · {data.rewardTotal}</Text><Pressable accessibilityRole="button" accessibilityLabel="Siguiente" className="min-h-11 justify-center" disabled={data.rewardPage >= rewardPages} onPress={() => data.setRewardPage(data.rewardPage + 1)}><Text className="p-2 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
      </> : <Text className="text-xs text-mp-muted">Tu permiso permite crear recompensas, pero no consultar el catálogo para editar las existentes.</Text>}
    </View> : null}
    {canReadRedemptions ? <View className={panel}>
      <SectionTitle detail="Aprobar crea un pedido de salón y confirma el consumo de puntos.">Solicitudes de canje</SectionTitle>
      <View className="mb-3 flex-row flex-wrap gap-2">{[['','Todos'],['pending','Pendientes'],['approved','Aprobados'],['rejected','Rechazados'],['cancelled','Cancelados'],['expired','Vencidos']].map(([value,label]) => <Pressable key={value || 'all'} accessibilityRole="button" accessibilityLabel={`Filtrar ${label}`} accessibilityState={{ selected: redemptions.status === value }} onPress={() => redemptions.setStatus(value)} className={`rounded-full px-3 py-2 ${redemptions.status === value ? 'bg-mp-forest' : 'bg-mp-sand'}`}><Text className={`text-xs ${redemptions.status === value ? 'text-white' : 'text-mp-muted'}`}>{label}</Text></Pressable>)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Actualizar solicitudes" disabled={redemptions.loading} onPress={() => void redemptions.load()} className="min-h-11 justify-center mb-2 self-end"><Text className="text-xs font-bold text-mp-green">{redemptions.loading ? 'Actualizando…' : 'Actualizar'}</Text></Pressable>
      {redemptions.error ? <View className="mb-2 rounded-xl bg-mp-sand p-3"><Text accessibilityRole="alert" className="text-xs text-mp-green">{redemptions.error}</Text><View className="mt-2 flex-row gap-4"><Pressable accessibilityRole="button" accessibilityLabel="Reintentar consulta" onPress={() => void redemptions.load()}><Text className="text-xs font-bold text-mp-green">Reintentar consulta</Text></Pressable>{redemptions.operation ? <Pressable accessibilityRole="button" accessibilityLabel="Consultar estado" onPress={() => void redemptions.reconcile()}><Text className="text-xs font-bold text-mp-flag">Consultar estado</Text></Pressable> : null}</View></View> : null}
      {redemptions.operation ? <View className="mb-2 rounded-xl bg-mp-sand p-3"><Text className="text-xs text-mp-muted">Resultado incierto. La clave y el cuerpo originales se conservaron.</Text><Pressable accessibilityRole="button" accessibilityLabel="Reintentar la misma decisión" disabled={redemptions.busy} onPress={() => void redemptions.decide({ id: redemptions.operation.redemptionId }, redemptions.operation.action, redemptions.operation.reason)} className="min-h-11 justify-center mt-2"><Text className="text-xs font-bold text-mp-green">Reintentar la misma decisión</Text></Pressable></View> : null}
      {redemptions.items.map((item) => <View key={item.id} className="mb-2 rounded-xl bg-mp-cream p-3"><Text className="text-xs font-bold text-mp-forest">{item.rewardName} · {redemptionStatuses[item.status] || item.status}</Text><Text className="mt-1 text-xs text-mp-muted">{item.productName} · {item.pointsCost} puntos · {formatDateTime(item.createdAt)}</Text><Text className="mt-1 text-xs text-mp-muted">Cliente {item.clientId} · Visita {item.visitId}</Text>{item.reason ? <Text className="mt-1 text-xs text-mp-green">{item.reason}</Text> : null}{item.orderId ? <Text className="mt-1 text-xs text-mp-flag">Pedido {item.orderId}</Text> : null}<Pressable accessibilityRole="button" accessibilityLabel={`Ver historial de ${item.rewardName}`} disabled={redemptions.busy || redemptions.detailLoading} onPress={() => void redemptions.loadDetail(item.id)} className="min-h-11 justify-center mt-2 self-start"><Text className="text-xs font-bold text-mp-flag">{redemptions.detailLoading ? 'Consultando…' : 'Ver historial'}</Text></Pressable>{canManageRedemptions && item.status === 'pending' ? <View className="mt-2 flex-row gap-2"><Pressable accessibilityRole="button" accessibilityLabel="Aprobar" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => setApproving(item)} className="min-h-11 justify-center rounded-lg bg-mp-green px-3 py-2"><Text className="text-xs font-bold text-white">Aprobar</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Rechazar" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => { setRejecting(item); setRejectReason(''); }} className="min-h-11 justify-center rounded-lg bg-mp-mist px-3 py-2"><Text className="text-xs font-bold text-mp-forest">Rechazar</Text></Pressable></View> : null}</View>)}
      {approving ? <View className="mb-2 rounded-xl bg-mp-mist p-3"><Text className="text-xs font-bold text-mp-forest">¿Aprobar el canje de {approving.rewardName}?</Text><Text className="mt-1 text-xs leading-4 text-mp-flag">Se descontarán los puntos y se creará el pedido de salón asociado.</Text><View className="mt-2 flex-row justify-end gap-2"><Pressable accessibilityRole="button" accessibilityLabel="Volver" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => setApproving(null)} className="min-h-11 justify-center rounded-lg bg-white px-3 py-2"><Text className="text-xs text-mp-muted">Volver</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Confirmar aprobación" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={async () => { const updated = await redemptions.decide(approving, 'approve'); if (updated) setApproving(null); }} className="min-h-11 justify-center rounded-lg bg-mp-green px-3 py-2"><Text className="text-xs font-bold text-white">Confirmar aprobación</Text></Pressable></View></View> : null}
      {rejecting ? <View className="rounded-xl bg-mp-sand p-3"><Text className="mb-2 text-xs font-bold text-mp-forest">Motivo del rechazo (1–500 caracteres)</Text><TextInput accessibilityLabel="Motivo del rechazo" editable={!redemptions.busy && !redemptions.operation} multiline maxLength={500} value={rejectReason} onChangeText={setRejectReason} className="mb-2 min-h-16 rounded-lg bg-white p-3 text-xs"/><View className="flex-row gap-2"><Pressable accessibilityRole="button" accessibilityLabel="Cancelar" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={() => setRejecting(null)} className="min-h-11 justify-center rounded-lg bg-white px-3 py-2"><Text className="text-xs text-mp-muted">Cancelar</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Confirmar rechazo" disabled={redemptions.busy || Boolean(redemptions.operation)} onPress={async () => { const updated = await redemptions.decide(rejecting, 'reject', rejectReason); if (updated) setRejecting(null); }} className="min-h-11 justify-center rounded-lg bg-mp-green px-3 py-2"><Text className="text-xs font-bold text-white">Confirmar rechazo</Text></Pressable></View></View> : null}
      {!redemptions.items.length && !redemptions.loading && !redemptions.error ? <Empty>No hay solicitudes para este estado.</Empty> : null}
      {Math.ceil(redemptions.total / redemptions.pageSize) > 1 ? <View className="flex-row items-center justify-between"><Pressable accessibilityRole="button" accessibilityLabel="Anterior" className="min-h-11 justify-center" disabled={redemptions.page <= 1} onPress={() => redemptions.setPage(redemptions.page - 1)}><Text className="p-2 text-xs font-bold text-mp-green">Anterior</Text></Pressable><Text className="text-xs text-mp-muted">{redemptions.page} / {Math.ceil(redemptions.total / redemptions.pageSize)} · {redemptions.total}</Text><Pressable accessibilityRole="button" accessibilityLabel="Siguiente" className="min-h-11 justify-center" disabled={redemptions.page >= Math.ceil(redemptions.total / redemptions.pageSize)} onPress={() => redemptions.setPage(redemptions.page + 1)}><Text className="p-2 text-xs font-bold text-mp-green">Siguiente</Text></Pressable></View> : null}
    </View> : null}
    <Modal visible={Boolean(redemptions.detail || redemptions.detailError || redemptions.detailLoading)} transparent animationType="fade" onRequestClose={redemptions.clearDetail}><View className="flex-1 justify-center bg-black/40 px-4 py-6"><View className="max-h-[85%] w-full max-w-[480px] self-center rounded-3xl bg-mp-cream p-5"><View className="mb-3 flex-row items-center justify-between"><Text className="text-lg font-bold text-mp-forest">Historial del canje</Text><Pressable accessibilityRole="button" accessibilityLabel="Cerrar historial" onPress={redemptions.clearDetail} className="h-11 w-11 items-center justify-center rounded-full bg-white"><X size={22} color={palette.green} /></Pressable></View><ScrollView>{redemptions.detailLoading ? <Text className="text-xs text-mp-muted">Consultando historial…</Text> : null}{redemptions.detailError ? <Text accessibilityRole="alert" className="text-xs text-mp-green">{redemptions.detailError}</Text> : null}{redemptions.detail ? <><Text className="text-xs text-mp-muted">{redemptions.detail.rewardName} · {redemptionStatuses[redemptions.detail.status] || redemptions.detail.status}</Text>{(redemptions.detail.history || []).map((entry, index) => <View key={`${entry.occurredAt}-${index}`} className="mt-3 rounded-xl bg-white p-3"><Text className="text-xs font-semibold text-mp-forest">{entry.event}</Text><Text className="mt-1 text-xs text-mp-muted">{formatDateTime(entry.occurredAt)}</Text>{Object.keys(entry.detail || {}).length ? <Text className="mt-1 text-xs text-mp-muted">{JSON.stringify(entry.detail)}</Text> : null}</View>)}{!redemptions.detail.history?.length ? <Text className="mt-3 text-xs text-mp-muted">No hay eventos de historial.</Text> : null}</> : null}</ScrollView></View></View></Modal>
    {!data.permissions.canReadPoints && !data.permissions.canConfigurePoints && !data.permissions.canReadRewards && !data.permissions.canManageRewards && !canReadRedemptions && !canManageRedemptions ? <View className={panel}><Text className="text-xs text-mp-muted">Tu cuenta no tiene permisos para puntos, recompensas o canjes.</Text><Button onPress={() => router.back()}>Volver</Button></View> : null}
    {editor ? <RewardEditor item={editor.item} pendingOperation={data.getPendingRewardWrite(editor.item?.id || 'new')} products={data.products} saving={data.rewardSaving} onSave={data.saveReward} onConflict={(latest) => setEditor((current) => ({ ...current, item: latest }))} onClose={() => setEditor(null)} /> : null}
  </AdminShell>;
}
