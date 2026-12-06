import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { getCurrentUser } from '@/shared/session/sessionStore';
import SheetModal from '@/features/admin/components/SheetModal';
import AdminShell from '@/features/admin/components/AdminShell';
import { Button, Chips, Empty } from '@/features/admin/components/AdminUI';
import useAdminBilling from '@/features/admin/hooks/useAdminBilling';
import AdminResolutionPanel from '@/features/admin/components/AdminResolutionPanel';
import { adminResolutionPrefix, resolutionSections } from '@/features/admin/hooks/useAdminCancellationRefunds';
import { hasActiveOperation } from '@/shared/api/useConfirmedOperation';
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { settlementStatusLabel } from '@/shared/payments/statusLabels';

const LIMIT = 20;
const accountStatuses = [{ value: 'open', label: 'Abiertas' }, { value: 'closed', label: 'Cerradas' }];
const settlementStatuses = [{ value: 'pending', label: 'Pendientes' }, { value: 'settled', label: 'Cobradas' }, { value: 'cancelled', label: 'Anuladas' }];

function parseUsdCents(value) {
  const text = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [dollars, cents = ''] = text.split('.');
  return Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
}

function ConfirmDialog({ request, onCancel, onConfirm }) {
  return <Modal visible={Boolean(request)} transparent animationType="fade" onRequestClose={onCancel}>
    <View className="flex-1 items-center justify-center bg-black/40 px-6">
      <View className="w-full max-w-[420px] rounded-2xl bg-mp-cream p-5">
        <Text accessibilityRole="header" className="text-base font-bold text-mp-forest">{request?.title}</Text>
        <Text className="mt-3 text-sm leading-5 text-mp-muted">{request?.message}</Text>
        <View className="mt-5 flex-row justify-end gap-3">
          <Pressable accessibilityLabel="Volver" accessibilityRole="button" onPress={onCancel} className="min-h-11 justify-center rounded-xl bg-mp-sand px-4 py-3"><Text className="text-xs font-semibold text-mp-green">Volver</Text></Pressable>
          <Pressable accessibilityLabel="Confirmar" accessibilityRole="button" onPress={onConfirm} className="min-h-11 justify-center rounded-xl bg-mp-green px-4 py-3"><Text className="text-xs font-semibold text-white">Confirmar</Text></Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}

function AccountCard({ item, model, confirmAction }) {
  return <View className="mb-3 rounded-2xl bg-white p-4">
    <Pressable accessibilityRole="button" accessibilityLabel={`Ver cuenta ${item.id.slice(0, 8)}`} onPress={() => void model.select(item)}>
      <Text className="text-sm font-bold text-mp-forest">Cuenta {item.id.slice(0, 8)} · {item.status === 'open' ? 'Abierta' : 'Cerrada'}</Text>
      <Text className="mt-1 text-xs text-mp-muted">{item.modality === 'local' ? 'Salón' : 'Domicilio'} · {formatMoney(item.pendingCents, item.currency)} pendiente</Text>
      <Text className="mt-1 text-xs text-mp-muted">{formatDateTime(item.createdAt)}</Text>
      {item.pendingSettlement ? <Text className="mt-1 text-xs text-mp-muted">Liquidación pendiente {formatMoney(item.pendingSettlement.totalCents, item.currency)}</Text> : null}
    </Pressable>
    {model.canManage && item.modality === 'local' && item.status === 'open' && !item.pendingSettlement ? <View className="mt-3"><Button disabled={model.busy} onPress={() => confirmAction('Preparar liquidación', 'Se comprobarán la jornada, la caja, los pedidos entregados y las cancelaciones pendientes.', () => model.create(item))}>Preparar liquidación</Button></View> : null}
  </View>;
}

function SettlementCard({ item, model }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Ver liquidación ${item.id.slice(0, 8)}`} onPress={() => void model.select(item)} className="min-h-11 justify-center mb-3 rounded-2xl bg-white p-4">
    <Text className="text-sm font-bold text-mp-forest">Liquidación {item.id.slice(0, 8)} · {settlementStatusLabel(item.status)}</Text>
    <Text className="mt-1 text-xs text-mp-muted">{formatMoney(item.totalCents, item.currency)} · cuenta {item.accountId.slice(0, 8)}</Text>
    {item.paymentId ? <Text className="mt-1 text-xs text-mp-muted">Pago {item.paymentId.slice(0, 8)}</Text> : null}
  </Pressable>;
}

function SettlementActions({ model, received, setReceived, reason, setReason, confirmAction }) {
  const item = model.selected;
  if (!item || item.status !== 'pending') return null;
  const total = item.totalCents || 0;
  const receivedCents = parseUsdCents(received);
  const local = item.modality === 'local';
  return <View className="mt-4 border-t border-mp-line pt-4">
    {local && model.canCollect && total > 0 ? <>
      <Text className="text-xs text-mp-ink">Total a cobrar {formatMoney(total, item.currency)}</Text>
      <TextInput accessibilityLabel="Efectivo recibido en dólares" keyboardType="decimal-pad" value={received} onChangeText={setReceived} placeholder="Efectivo recibido en dólares" className="my-2 rounded-xl bg-white p-3 text-sm" />
      <Button disabled={model.busy || receivedCents === null || receivedCents < total} onPress={() => confirmAction('Cobrar en efectivo', `Se registrará ${formatMoney(receivedCents || 0, item.currency)} recibido.`, () => model.collect(receivedCents))}>Cobrar en efectivo</Button>
    </> : null}
    {local && model.canCollect && total === 0 ? <Button disabled={model.busy} onPress={() => confirmAction('Finalizar cuenta sin pago', 'Se cerrará la cuenta sin registrar un pago.', model.completeZero)}>Finalizar sin pago</Button> : null}
    {model.canManage ? <>
      <TextInput accessibilityLabel="Motivo para anular liquidación" value={reason} onChangeText={setReason} maxLength={500} placeholder="Motivo para anular" className="my-2 rounded-xl bg-white p-3 text-sm" />
      <Button disabled={model.busy || reason.trim().length < 1} onPress={() => confirmAction('Anular liquidación', 'No se podrá anular si hay una transferencia pendiente.', () => model.cancel(reason.trim()))}>Anular liquidación</Button>
    </> : null}
    {!local ? <Text className="mt-2 text-xs text-mp-muted">Los domicilios se liquidan con el pedido y su transferencia se revisa en Domicilios.</Text> : null}
  </View>;
}

function AccountDetail({ item, model, confirmAction }) {
  return <>
    <Text className="text-xs leading-5 text-mp-ink">Modalidad: {item.modality === 'local' ? 'Salón' : 'Domicilio'}{`\n`}Estado: {item.status === 'open' ? 'Abierta' : 'Cerrada'}{`\n`}Total: {formatMoney(item.totalCents, item.currency)}{`\n`}Pagado: {formatMoney(item.paidCents, item.currency)}{`\n`}Pendiente: {formatMoney(item.pendingCents, item.currency)}{`\n`}Reembolso pendiente: {formatMoney(item.refundPendingCents, item.currency)}{`\n`}Reembolsado: {formatMoney(item.refundedCents, item.currency)}{`\n`}Creada: {formatDateTime(item.createdAt)}</Text>
    {item.items?.map((line) => <Text key={line.id} className="mt-2 text-xs text-mp-ink">{line.quantity} x {line.productName} · {formatMoney(line.subtotalCents, item.currency)}</Text>)}
    {item.pendingSettlement ? <Text className="mt-3 text-xs text-mp-muted">Liquidación pendiente: {formatMoney(item.pendingSettlement.totalCents, item.currency)}</Text> : null}
    {item.status === 'open' && item.modality === 'local' && !item.pendingSettlement && model.canManage ? <Button disabled={model.busy} onPress={() => confirmAction('Preparar liquidación', 'Se comprobarán la jornada, la caja, los pedidos entregados y las cancelaciones pendientes.', () => model.create(item))}>Preparar liquidación</Button> : null}
  </>;
}

function SettlementDetail({ item, model, received, setReceived, reason, setReason, confirmAction }) {
  return <>
    <Text className="text-xs leading-5 text-mp-ink">Estado: {settlementStatusLabel(item.status)}{`\n`}Total: {formatMoney(item.totalCents, item.currency)}{`\n`}Modalidad: {item.modality ? (item.modality === 'local' ? 'Salón' : 'Domicilio') : 'No disponible con tus permisos'}{`\n`}Resolución: {item.resolution || 'Pendiente'}{`\n`}Creada: {formatDateTime(item.createdAt)}{item.settledAt ? `\nCobrada: ${formatDateTime(item.settledAt)}` : ''}{item.cancelledAt ? `\nAnulada: ${formatDateTime(item.cancelledAt)}` : ''}</Text>
    {item.items?.map((line) => <Text key={line.id} className="mt-2 text-xs text-mp-ink">{line.quantity} x {line.productName} · {formatMoney(line.subtotalCents, item.currency)}</Text>)}
    {item.cancellationReason ? <Text className="mt-2 text-xs text-mp-red">Motivo de anulación: {item.cancellationReason}</Text> : null}
    <SettlementActions model={model} received={received} setReceived={setReceived} reason={reason} setReason={setReason} confirmAction={confirmAction} />
  </>;
}

function Detail({ model, confirmAction }) {
  const [received, setReceived] = useState('');
  const [reason, setReason] = useState('');
  const item = model.selected;
  return <SheetModal visible={Boolean(item)} title={`Detalle de ${model.section === 'accounts' ? 'cuenta' : 'liquidación'}`} closeDisabled={model.busy} onClose={() => model.select(null)}>
      {model.detailLoading ? <Text>Consultando detalle…</Text> : item ? <ScrollView>
        {model.error ? <Text accessibilityRole="alert" className="text-xs text-mp-red">{model.error}</Text> : model.section === 'accounts' ? <AccountDetail item={item} model={model} confirmAction={confirmAction} /> : <SettlementDetail item={item} model={model} received={received} setReceived={setReceived} reason={reason} setReason={setReason} confirmAction={confirmAction} />}
        {model.notice ? <Text className="mt-3 text-xs text-mp-flag">{model.notice}</Text> : null}
        {model.operation ? <View className="mt-3"><Button onPress={model.refreshSelected}>Consultar estado</Button><View className="mt-2"><Button onPress={model.retry}>Reintentar misma operación</Button></View></View> : null}
        {model.error ? <Button onPress={model.refreshSelected}>Actualizar detalle</Button> : null}
      </ScrollView> : null}
  </SheetModal>;
}

function PendingOperation({ model }) {
  if (!model.operation || model.selected) return null;
  return <View className="my-3 rounded-xl bg-mp-sand p-4">
    <Text className="text-xs font-semibold text-mp-olive">Hay una operación cuyo resultado aún no se confirma.</Text>
    {model.notice ? <Text className="mt-1 text-xs text-mp-muted">{model.notice}</Text> : null}
    {model.error ? <Text accessibilityRole="alert" className="mt-1 text-xs text-mp-red">{model.error}</Text> : null}
    <View className="mt-2"><Button disabled={model.busy} onPress={model.refreshSelected}>Consultar estado</Button></View>
    <View className="mt-2"><Button disabled={model.busy} onPress={model.retry}>Reintentar misma operación</Button></View>
  </View>;
}

function BillingAccounts({ model }) {
  const [confirmation, setConfirmation] = useState(null);
  const confirmAction = (title, message, run) => setConfirmation({ title, message, run });
  const filters = model.section === 'accounts' ? accountStatuses : settlementStatuses;
  const items = model.section === 'accounts' ? model.accounts : model.settlements;
  return <>
    <PendingOperation model={model} />
    <View className="mt-3"><Chips items={filters} value={model.status} onChange={model.setStatus} /></View>
    {model.error && !model.selected && !model.operation ? <View className="my-3 rounded-xl bg-white p-4"><Text accessibilityRole="alert" className="text-xs text-mp-red">{model.error}</Text><Button onPress={model.load}>Reintentar</Button></View> : null}
    {model.notice && !model.selected && !model.operation ? <Text className="my-2 text-xs text-mp-flag">{model.notice}</Text> : null}
    {model.loading ? <Text className="my-5 text-center text-xs text-mp-muted">Cargando…</Text> : null}
    {!model.loading && !model.error && !items.length ? <Empty>No hay registros en este filtro.</Empty> : null}
    {items.map((item) => model.section === 'accounts' ? <AccountCard key={item.id} item={item} model={model} confirmAction={confirmAction} /> : <SettlementCard key={item.id} item={item} model={model} />)}
    {model.total > LIMIT ? <View className="my-3 flex-row justify-between"><Button disabled={model.page <= 1} onPress={() => model.setPage(model.page - 1)}>Anterior</Button><Text>Página {model.page} de {model.maxPage}</Text><Button disabled={model.page >= model.maxPage} onPress={() => model.setPage(model.page + 1)}>Siguiente</Button></View> : null}
    <Detail key={model.selected?.id || 'empty'} model={model} confirmAction={confirmAction} />
    <ConfirmDialog request={confirmation} onCancel={() => setConfirmation(null)} onConfirm={() => { const run = confirmation?.run; setConfirmation(null); run?.(); }} />
  </>;
}

const tabs = [
  { value: 'accounts', label: 'Cuentas', permission: 'accounts.read' },
  { value: 'settlements', label: 'Liquidaciones', permission: 'settlements.read' },
  ...Object.entries(resolutionSections).map(([value, config]) => ({ value, label: config.label, permission: config.read })),
];

export default function BillingScreen() {
  const user = getCurrentUser();
  const permissions = user?.permissions || [];
  const sections = tabs.filter(({ permission }) => permissions.includes(permission));
  const [choice, setChoice] = useState(null);
  const section = sections.find(({ value }) => choice === value)?.value ?? sections[0]?.value;
  const accountTab = sections.find(({ value }) => !resolutionSections[value])?.value;
  const model = useAdminBilling(permissions, accountTab);

  function selectSection(value) {
    if (value === section || model.busy || model.operation || hasActiveOperation(adminResolutionPrefix(user))) return;
    if (!resolutionSections[value] && model.section !== value) model.changeSection(value);
    setChoice(value);
  }

  return (
    <AdminShell title="Cuentas y cobros" subtitle="Consulta y gestiona pagos y pedidos" showAdd={false}>
      <Chips items={sections} value={section} onChange={selectSection} />
      {resolutionSections[section] ? <AdminResolutionPanel key={section} section={section} user={user} /> : null}
      {section && !resolutionSections[section] ? <BillingAccounts model={model} /> : null}
      {section ? null : <Empty>Tu cuenta no tiene permiso para consultar estas secciones.</Empty>}
    </AdminShell>
  );
}

