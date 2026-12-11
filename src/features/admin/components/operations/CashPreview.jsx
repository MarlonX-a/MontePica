import { Text, View } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import {
  BlockerList,
  Field,
  LabelValue,
  Section,
} from '@/features/admin/components/operations/OperationsParts';
import { formatMoney } from '@/shared/format/formatMoney';

export default function CashPreview({
  model,
  counted,
  setCounted,
  reason,
  setReason,
}) {
  const preview = model.cashPreview;
  if (!preview) return null;
  const difference =
    Number(counted.replace(',', '.')) * 100 - preview.expectedCents;
  return (
    <Section title="Revisión y cierre de caja">
      <LabelValue
        label="Saldo inicial"
        value={formatMoney(preview.openingCents, preview.currency)}
      />
      <LabelValue
        label="Ingresos en efectivo"
        value={formatMoney(preview.cashIncomeCents, preview.currency)}
      />
      <LabelValue
        label="Devoluciones en efectivo"
        value={formatMoney(preview.cashRefundsCents, preview.currency)}
      />
      <LabelValue
        label="Saldo esperado"
        value={formatMoney(preview.expectedCents, preview.currency)}
      />
      <LabelValue
        label="Transferencias confirmadas (informativo)"
        value={formatMoney(preview.confirmedTransferCents, preview.currency)}
      />
      <Text className="mb-2 mt-2 text-xs font-bold text-mp-forest">
        Bloqueos ({preview.canClose ? 'ninguno' : 'revisar'})
      </Text>
      <BlockerList groups={preview.blockers} />
      <View className="mt-2 flex-row gap-2">
        <Button
          disabled={model.loading || model.cashPreviewPage <= 1}
          onPress={() =>
            model.loadCash(model.selectedCash, model.cashPreviewPage - 1)
          }
        >
          Página anterior de bloqueos
        </Button>
        <Button
          disabled={
            model.loading ||
            model.cashPreviewPage * 20 >=
              Math.max(
                0,
                ...Object.values(preview.blockers || {}).map(
                  (group) => group.total || 0,
                ),
              )
          }
          onPress={() =>
            model.loadCash(model.selectedCash, model.cashPreviewPage + 1)
          }
        >
          Siguiente página de bloqueos
        </Button>
      </View>
      {preview.pendingRefunds?.total ? (
        <Text className="my-2 text-xs text-mp-muted">
          Devoluciones pendientes: {preview.pendingRefunds.total} ·{' '}
          {formatMoney(preview.pendingRefunds.amountCents, preview.currency)}.
          Se muestran aparte; revisa el resultado permitido.
        </Text>
      ) : null}
      <Field
        label="Efectivo contado (USD)"
        value={counted}
        onChange={setCounted}
        keyboardType="decimal-pad"
        editable={
          model.canCloseCash &&
          preview.canClose &&
          !model.busy &&
          !model.uncertain
        }
      />
      {Math.abs(difference) >= 1 ? (
        <Field
          label="Motivo de la diferencia (obligatorio)"
          value={reason}
          onChange={setReason}
          editable={model.canCloseCash && !model.busy && !model.uncertain}
          placeholder="Explica el faltante o sobrante"
        />
      ) : null}
      {!model.canCloseCash ? (
        <Text className="text-xs text-mp-muted">
          Tu cuenta no tiene permiso para cerrar caja.
        </Text>
      ) : null}
      {model.uncertain?.kind === 'cash' ? (
        <View className="mt-2">
          <Button disabled={model.busy} onPress={model.reconcile}>
            Consultar cierre registrado
          </Button>
          <Button disabled={model.busy} onPress={model.retryUncertain}>
            Reintentar mismo cierre
          </Button>
        </View>
      ) : null}
    </Section>
  );
}
