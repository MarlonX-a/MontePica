import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import OperationControls from '@/components/ui/OperationControls';
import SheetModal from '@/features/admin/components/SheetModal';
import {
  Badge,
  Button,
  Chips,
  Empty,
} from '@/features/admin/components/AdminUI';
import { createPlaceLookup } from '@/features/admin/api/placeLookup';
import {
  describePlace,
  resolutionStatus,
} from '@/features/admin/data/billingMapper';
import {
  RESOLUTION_PAGE_SIZE,
  adminResolutionPrefix,
  useAdminResolutionDetail,
  useAdminResolutionList,
} from '@/features/admin/hooks/useAdminCancellationRefunds';
import { usePendingOperationIds } from '@/shared/api/useConfirmedOperation';
import { formatDateTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const filters = {
  cancellations: [
    { value: 'pending', label: 'Por decidir' },
    { value: 'approved', label: 'Aprobadas' },
    { value: 'rejected', label: 'Rechazadas' },
    { value: '', label: 'Todas' },
  ],
  refunds: [
    { value: 'pending', label: 'Por devolver' },
    { value: 'completed', label: 'Devueltos' },
    { value: '', label: 'Todos' },
  ],
};
const emptyPlaces = {
  orders: new Map(),
  places: { tableCodeByVisit: new Map(), aliasByParticipant: new Map() },
};
const inputClass =
  'min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest';

function amountOf(item, order) {
  if (item.amountCents != null)
    return formatMoney(item.amountCents, item.currency);
  return order ? formatMoney(order.totalCents, order.currency) : '';
}

function placeOf(order, places) {
  return order
    ? describePlace(order, places)
    : { title: 'Pedido', subtitle: '' };
}

function ResolutionCard({ section, item, lookup, onPress, disabled }) {
  const order = lookup.orders.get(item.orderId);
  const place = placeOf(order, lookup.places);
  const status = resolutionStatus(section, item.status);
  const amount = amountOf(item, order);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${place.title} ${place.subtitle}, ${status.label}, ${amount}`}
      disabled={disabled}
      onPress={onPress}
      className="mb-3 min-h-20 flex-row items-center gap-3 rounded-2xl bg-white p-4 active:bg-mp-mist"
    >
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-mp-forest"
        >
          {place.title}
          {place.subtitle ? (
            <Text className="font-normal text-mp-ink"> · {place.subtitle}</Text>
          ) : null}
        </Text>
        {item.reason ? (
          <Text numberOfLines={1} className="mt-1 text-sm text-mp-ink">
            {item.reason}
          </Text>
        ) : null}
        <Text className="mt-1 text-sm text-mp-muted">
          {formatDateTime(item.createdAt)}
        </Text>
        <View className="mt-2">
          <Badge tone={status.tone}>{status.label}</Badge>
        </View>
      </View>
      {amount ? (
        <Text className="text-xl font-bold text-mp-forest">{amount}</Text>
      ) : null}
    </Pressable>
  );
}

function Fact({ label, value }) {
  if (!value) return null;
  return (
    <View className="flex-row justify-between gap-3 py-1">
      <Text className="text-sm text-mp-muted">{label}</Text>
      <Text className="flex-1 text-right text-sm text-mp-forest">{value}</Text>
    </View>
  );
}

function CancellationDecision({ onPrepare, locked }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  if (rejecting) {
    return (
      <View className="mt-4 gap-2">
        <TextInput
          accessibilityLabel="Motivo del rechazo"
          value={reason}
          onChangeText={setReason}
          maxLength={500}
          placeholder="Motivo que verá el cliente"
          placeholderTextColor={palette.muted}
          className={inputClass}
        />
        <Button
          disabled={locked || !reason.trim()}
          onPress={() =>
            onPrepare(
              'reject',
              { reason: reason.trim() },
              'Rechazar cancelación',
              'El cliente verá el motivo y el pedido seguirá su curso.',
            )
          }
        >
          Rechazar cancelación
        </Button>
        <Button secondary disabled={locked} onPress={() => setRejecting(false)}>
          Volver
        </Button>
      </View>
    );
  }
  return (
    <View className="mt-4 gap-2">
      <Button
        disabled={locked}
        onPress={() =>
          onPrepare(
            'approve',
            {},
            'Aprobar cancelación',
            'El pedido se cancelará. Si ya estaba pagado, el reembolso quedará en Reembolsos.',
          )
        }
      >
        Aprobar cancelación
      </Button>
      <Button secondary disabled={locked} onPress={() => setRejecting(true)}>
        Rechazar
      </Button>
    </View>
  );
}

function RefundForm({ item, onPrepare, locked }) {
  const [method, setMethod] = useState('cash');
  const [recipient, setRecipient] = useState('');
  const [reference, setReference] = useState('');
  const isCash = method === 'cash';
  const body = isCash
    ? { method, notes: '', recipientName: recipient.trim() }
    : {
        method,
        notes: '',
        bankOperationReference: reference
          .normalize('NFC')
          .trim()
          .toLocaleUpperCase('es'),
      };
  const valid = isCash
    ? body.recipientName.length > 0
    : body.bankOperationReference.length > 0;
  const amount = formatMoney(item.amountCents, item.currency);
  return (
    <View className="mt-4 gap-2">
      <Chips
        items={[
          { value: 'cash', label: 'Efectivo' },
          { value: 'transfer', label: 'Transferencia' },
        ]}
        value={method}
        onChange={(value) => !locked && setMethod(value)}
      />
      {isCash ? (
        <TextInput
          accessibilityLabel="Quién recibe el dinero"
          value={recipient}
          onChangeText={setRecipient}
          maxLength={160}
          placeholder="Quién recibe el dinero"
          placeholderTextColor={palette.muted}
          className={inputClass}
        />
      ) : (
        <TextInput
          accessibilityLabel="Número de comprobante del banco"
          value={reference}
          onChangeText={setReference}
          maxLength={120}
          placeholder="Número de comprobante"
          placeholderTextColor={palette.muted}
          autoCapitalize="characters"
          className={inputClass}
        />
      )}
      <Button
        disabled={locked || !valid}
        onPress={() =>
          onPrepare(
            'execute',
            body,
            'Registrar devolución',
            `Confirma que ya entregaste ${amount} ${isCash ? 'en efectivo' : 'por transferencia'}.`,
          )
        }
      >
        {`Registrar devolución de ${amount}`}
      </Button>
    </View>
  );
}

function ResolutionSheet({
  section,
  itemId,
  user,
  lookup,
  refreshList,
  onClose,
}) {
  const model = useAdminResolutionDetail({
    section,
    itemId,
    user,
    refreshList,
  });
  const { item } = model;
  const locked =
    model.busy ||
    Boolean(model.operation || model.confirmation) ||
    model.loading ||
    Boolean(model.loadError);
  const order = item ? lookup.orders.get(item.orderId) : null;
  const place = placeOf(order, lookup.places);
  const status = item ? resolutionStatus(section, item.status) : null;

  function prepare(action, body, title, message) {
    model.prepare({
      action,
      body,
      title,
      message,
      versionId: item.versionId,
      orderStatus: item.orderStatus,
      amountCents: item.amountCents,
    });
  }

  const Decision = section === 'refunds' ? RefundForm : CancellationDecision;
  return (
    <SheetModal
      visible
      title={place.title}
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
          {model.loading && !item ? (
            <Text className="text-sm text-mp-muted">Cargando…</Text>
          ) : null}
          {model.loadError ? (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-sm text-mp-red"
            >
              {model.loadError}
            </Text>
          ) : null}
          {item ? (
            <>
              <View className="mb-3 flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-base text-mp-ink">
                  {place.subtitle ||
                    (section === 'refunds'
                      ? 'Devolución'
                      : 'Cancelación de pedido')}
                </Text>
                <Badge tone={status.tone}>{status.label}</Badge>
              </View>
              <View className="rounded-2xl bg-white p-4">
                <Text className="text-sm text-mp-muted">
                  {section === 'refunds'
                    ? 'Monto a devolver'
                    : 'Total del pedido'}
                </Text>
                <Text className="mt-1 text-2xl font-bold text-mp-forest">
                  {amountOf(item, order) || '—'}
                </Text>
                <View className="mt-3 border-t border-mp-line pt-2">
                  <Fact label="Motivo del cliente" value={item.reason} />
                  <Fact
                    label="Motivo del rechazo"
                    value={item.rejectionReason}
                  />
                  <Fact
                    label="Método"
                    value={
                      item.method &&
                      (item.method === 'cash' ? 'Efectivo' : 'Transferencia')
                    }
                  />
                  <Fact label="Recibió" value={item.recipientName} />
                  <Fact
                    label="Comprobante"
                    value={item.bankOperationReference}
                  />
                  <Fact
                    label="Decidida"
                    value={item.decidedAt && formatDateTime(item.decidedAt)}
                  />
                  <Fact
                    label="Devuelto"
                    value={item.executedAt && formatDateTime(item.executedAt)}
                  />
                </View>
              </View>
              {model.canWrite &&
              item.status === 'pending' &&
              !model.confirmation &&
              !model.operation ? (
                <Decision item={item} locked={locked} onPrepare={prepare} />
              ) : null}
              <OperationControls model={model} />
              <Text className="mt-4 text-center text-xs text-mp-muted">
                Solicitada {formatDateTime(item.createdAt)}
              </Text>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SheetModal>
  );
}

function usePlacesFor(items, permissions) {
  const [lookup, setLookup] = useState(emptyPlaces);
  const resolver = useRef(createPlaceLookup(permissions));
  const ids = items.map((item) => item.orderId).join(',');
  useEffect(() => {
    if (!ids) return undefined;
    const controller = new AbortController();
    resolver.current
      .resolveOrders(ids.split(','), controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setLookup(result);
      })
      .catch(() => {
        // Places are optional; cards keep their amount and status.
      });
    return () => controller.abort();
  }, [ids]);
  return lookup;
}

export default function AdminResolutionPanel({ section, user }) {
  const model = useAdminResolutionList(section);
  const [itemId, setItemId] = useState(null);
  const pendingIds = usePendingOperationIds(
    adminResolutionPrefix(user) + section + ':',
  );
  const items = model.result?.items ?? [];
  const lookup = usePlacesFor(items, user?.permissions || []);
  const lastPage = Math.max(
    1,
    Math.ceil((model.result?.total ?? 0) / RESOLUTION_PAGE_SIZE),
  );

  return (
    <View>
      {pendingIds.map((id) => (
        <View key={id} className="mb-3 rounded-2xl bg-mp-sand p-4">
          <Text className="mb-2 text-sm text-mp-olive">
            Hay una acción sin confirmar.
          </Text>
          <Button disabled={Boolean(itemId)} onPress={() => setItemId(id)}>
            Revisar
          </Button>
        </View>
      ))}
      <Chips
        items={filters[section]}
        value={model.status}
        onChange={(value) => !itemId && model.setStatus(value)}
      />
      {model.loading ? (
        <Text className="my-3 text-center text-sm text-mp-muted">
          Cargando…
        </Text>
      ) : null}
      {model.error ? (
        <View className="mb-3 rounded-2xl bg-white p-4">
          <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
            {model.error}
          </Text>
          <Button onPress={() => void model.load()}>Reintentar</Button>
        </View>
      ) : null}
      {!model.loading && !model.error && !items.length ? (
        <Empty>No hay registros en este filtro.</Empty>
      ) : null}
      {!model.loading && !model.error
        ? items.map((item) => (
            <ResolutionCard
              key={item.id}
              section={section}
              item={item}
              lookup={lookup}
              disabled={Boolean(itemId)}
              onPress={() => setItemId(item.id)}
            />
          ))
        : null}
      {lastPage > 1 ? (
        <View className="mt-2 flex-row items-center justify-between gap-3">
          <Button
            secondary
            disabled={model.page <= 1 || model.loading}
            onPress={() => model.setPage(model.page - 1)}
          >
            Anterior
          </Button>
          <Text className="text-sm text-mp-muted">
            {model.page} / {lastPage}
          </Text>
          <Button
            secondary
            disabled={model.page >= lastPage || model.loading}
            onPress={() => model.setPage(model.page + 1)}
          >
            Siguiente
          </Button>
        </View>
      ) : null}
      {itemId ? (
        <ResolutionSheet
          key={itemId}
          section={section}
          itemId={itemId}
          user={user}
          lookup={lookup}
          refreshList={model.load}
          onClose={() => setItemId(null)}
        />
      ) : null}
    </View>
  );
}
