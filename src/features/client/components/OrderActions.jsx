import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ActionButton from '@/features/client/components/ActionButton';
import FailureMessage from '@/features/client/components/FailureMessage';
import OrderEditor from '@/features/client/components/OrderEditor';
import {
  cancellationRequestLabel,
  orderActionSet,
} from '@/features/client/data/orderActions';
import useOrderLifecycle from '@/features/client/hooks/useOrderLifecycle';
import useLivePolling from '@/shared/hooks/useLivePolling';
import { formatTime } from '@/shared/format/formatDateTime';
import { formatMoney } from '@/shared/format/formatMoney';

const CANCEL_REASONS = [
  'Me equivoqué de producto',
  'Ya no lo quiero',
  'Está tardando mucho',
];
const REFUND_LABELS = { pending: 'pendiente', completed: 'completado' };

function ReasonPicker({ title, confirmLabel, disabled, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  return (
    <View className="rounded-2xl border border-mp-line bg-white p-4">
      <Text className="text-base font-bold text-mp-forest">{title}</Text>
      <View accessibilityRole="radiogroup" className="mt-3" style={{ gap: 8 }}>
        {CANCEL_REASONS.map((option) => {
          const selected = option === reason;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => setReason(option)}
              className={`min-h-12 justify-center rounded-xl px-4 ${selected ? 'bg-mp-forest' : 'border border-mp-line bg-mp-cream'}`}
            >
              <Text
                className={`text-base ${selected ? 'font-bold text-white' : 'text-mp-forest'}`}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ActionButton
        label={confirmLabel}
        variant="danger"
        className="mt-4"
        disabled={disabled || !reason}
        onPress={() => onConfirm(reason)}
      />
      <ActionButton
        label="Volver"
        variant="quiet"
        className="mt-1"
        disabled={disabled}
        onPress={onClose}
      />
    </View>
  );
}

function Confirmation({ model }) {
  return (
    <View className="rounded-2xl border border-mp-line bg-white p-4">
      <Text className="text-base font-bold text-mp-forest">
        {model.confirmation.title}
      </Text>
      <Text className="mt-1 text-sm leading-5 text-mp-muted">
        {model.confirmation.message}
      </Text>
      <ActionButton
        label="Confirmar"
        className="mt-4"
        busy={model.busy}
        onPress={model.confirm}
      />
      <ActionButton
        label="Volver"
        variant="quiet"
        className="mt-1"
        disabled={model.busy}
        onPress={model.cancelConfirmation}
      />
    </View>
  );
}

// Exactly one message: an error, an unconfirmed send (with its single action) or a confirmation notice.
function OperationMessage({ model }) {
  if (model.error) return <FailureMessage message={model.error} />;
  if (model.operation && !model.busy) {
    return (
      <FailureMessage
        message="No pudimos confirmar el cambio. Consulta el estado antes de reintentar."
        actionLabel={model.canRetry ? 'Reintentar' : 'Consultar estado'}
        onAction={model.canRetry ? model.retry : model.reconcile}
      />
    );
  }
  if (model.notice)
    return <Text className="text-sm text-mp-flag">{model.notice}</Text>;
  return null;
}

function Refunds({ refunds }) {
  if (!refunds?.length) return null;
  return refunds.map((refund) => (
    <Text key={refund.id} className="text-sm text-mp-forest">
      Reembolso {REFUND_LABELS[refund.status] ?? 'en revisión'}:{' '}
      {formatMoney(refund.amountCents, refund.currency)}
    </Text>
  ));
}

function RequestStatus({ request }) {
  if (!request) return null;
  return (
    <View className="rounded-2xl bg-mp-mist p-4">
      <Text className="text-base font-semibold text-mp-forest">
        {cancellationRequestLabel(request.status)}
      </Text>
      {request.rejectionReason ? (
        <Text className="mt-1 text-sm text-mp-muted">
          Motivo: {request.rejectionReason}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * The actions allowed for one order, and only those: change or cancel while it is received,
 * ask the waiter to cancel once it is being prepared, nothing after it was delivered.
 */
export default function OrderActions({ order, onUpdated, refreshOrder }) {
  const model = useOrderLifecycle(order, onUpdated, refreshOrder);
  const [mode, setMode] = useState(null);
  const actions = model.data
    ? orderActionSet({
        order,
        requests: model.data.requests,
        payments: model.data.payments,
      })
    : { kind: 'loading' };
  const kindRef = useRef(actions.kind);
  kindRef.current = actions.kind;
  const locked = model.busy || Boolean(model.confirmation || model.operation);

  // The waiter decides a cancellation request; poll it only while it is pending.
  const pollRequest = useCallback(async () => {
    if (kindRef.current === 'cancellationPending') await model.load();
  }, [model.load]);
  useLivePolling(pollRequest);

  useEffect(() => {
    if (model.completedAction) setMode(null);
  }, [model.completedAction]);

  const prepare = (action, title, message, body, requestId) =>
    model.prepare({
      action,
      title,
      message,
      orderId: order.id,
      status: order.status,
      requestId,
      requestIds: model.data.requests.map((entry) => entry.id),
      body: { ...body, expectedVersion: order.version },
    });

  if (actions.kind === 'loading') {
    return model.loadError ? (
      <FailureMessage
        message={model.loadError}
        actionLabel="Reintentar"
        onAction={() => void model.load()}
      />
    ) : null;
  }

  const content = () => {
    if (model.confirmation) return <Confirmation model={model} />;
    if (mode === 'edit') {
      return (
        <OrderEditor
          order={order}
          locked={locked}
          onClose={() => setMode(null)}
          onSave={(body) =>
            prepare(
              'edit',
              'Guardar cambios',
              'Tu pedido se actualizará con estos productos y se recalculará el total.',
              body,
            )
          }
        />
      );
    }
    if (mode === 'cancel' || mode === 'request') {
      const isCancel = mode === 'cancel';
      return (
        <ReasonPicker
          title={isCancel ? '¿Por qué cancelas?' : '¿Por qué quieres cancelar?'}
          confirmLabel={
            isCancel ? 'Cancelar pedido' : 'Enviar solicitud al mesero'
          }
          disabled={locked}
          onClose={() => setMode(null)}
          onConfirm={(reason) =>
            prepare(
              mode,
              isCancel ? 'Cancelar pedido' : 'Pedir cancelación',
              isCancel
                ? 'El pedido se cancelará y no se preparará.'
                : 'El mesero revisará tu solicitud porque el pedido ya se está preparando.',
              { reason },
            )
          }
        />
      );
    }
    switch (actions.kind) {
      case 'change':
        return (
          <>
            {order.editableUntil ? (
              <Text className="text-sm text-mp-muted">
                Puedes cambiarlo hasta las {formatTime(order.editableUntil)}.
              </Text>
            ) : null}
            <ActionButton
              label="Cambiar pedido"
              variant="secondary"
              disabled={locked}
              onPress={() => setMode('edit')}
            />
            <ActionButton
              label="Cancelar pedido"
              variant="quiet"
              disabled={locked}
              onPress={() => setMode('cancel')}
            />
          </>
        );
      case 'cancel':
        return (
          <ActionButton
            label="Cancelar pedido"
            variant="quiet"
            disabled={locked}
            onPress={() => setMode('cancel')}
          />
        );
      case 'requestCancellation':
        return (
          <>
            <RequestStatus request={actions.lastRequest} />
            <ActionButton
              label="Pedir cancelación al mesero"
              variant="quiet"
              disabled={locked}
              onPress={() => setMode('request')}
            />
          </>
        );
      case 'cancellationPending':
        return (
          <>
            <RequestStatus request={actions.request} />
            <ActionButton
              label="Retirar solicitud"
              variant="quiet"
              disabled={locked}
              onPress={() =>
                prepare(
                  'withdraw',
                  'Retirar solicitud',
                  'Tu pedido seguirá en preparación.',
                  {},
                  actions.request.id,
                )
              }
            />
          </>
        );
      default:
        return actions.note ? (
          <Text className="text-sm text-mp-muted">{actions.note}</Text>
        ) : null;
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <OperationMessage model={model} />
      {content()}
      <Refunds refunds={model.data.refunds} />
    </View>
  );
}
