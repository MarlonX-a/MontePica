import { Text, View } from "react-native";
import { Button } from "@/features/admin/components/AdminUI";
import { DayBlockers, Field, LabelValue, Section, operationLabel } from "@/features/admin/components/operations/OperationsParts";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";
import { formatMoney } from '@/shared/format/formatMoney';

export default function DayClose({ model, notes, setNotes }) {
  const preview = model.dayPreview;
  if (!preview) return null;
  return (
    <Section
      title={`Cierre de jornada ${formatBusinessDate(model.selectedDay?.businessDate)}`.trim()}
    >
      <Text className="mb-2 text-xs font-semibold text-mp-forest">
        Conteos
      </Text>
      {Object.entries(preview.counts || {}).map(([key, value]) => (
        <LabelValue key={key} label={operationLabel(key)} value={value} />
      ))}
      <Text className="mb-2 mt-2 text-xs font-semibold text-mp-forest">
        Bloqueos · {preview.totalBlockers || 0}
      </Text>
      <DayBlockers items={preview.blockers} />
      <View className="mt-2 flex-row gap-2">
        <Button
          disabled={model.loading || model.dayPreviewPage <= 1}
          onPress={() =>
            model.loadDay(model.selectedDay.id, model.dayPreviewPage - 1)
          }
        >
          Bloqueos anteriores
        </Button>
        <Button
          disabled={
            model.loading ||
            model.dayPreviewPage * (preview.limit || 20) >=
              preview.totalBlockers
          }
          onPress={() =>
            model.loadDay(model.selectedDay.id, model.dayPreviewPage + 1)
          }
        >
          Más bloqueos
        </Button>
      </View>
      <Text className="mb-2 mt-2 text-xs font-semibold text-mp-forest">
        Acciones que se ejecutarán
      </Text>
      {Object.entries(preview.cleanupActions || {}).map(([key, value]) => (
        <LabelValue key={key} label={operationLabel(key)} value={value} />
      ))}
      {preview.pendingRefunds?.total ? (
        <Text className="my-2 text-xs text-mp-muted">
          Reembolsos pendientes: {preview.pendingRefunds.total} ·{" "}
          {formatMoney(preview.pendingRefunds.amountCents, preview.currency)}.
        </Text>
      ) : null}
      {preview.canClose && model.canCloseDay ? (
        <Field
          label="Notas del cierre (opcional, máximo 500)"
          value={notes}
          onChange={setNotes}
          editable={!model.busy && !model.uncertain}
        />
      ) : null}
      {!preview.canClose ? (
        <Text className="mt-2 text-xs text-mp-green">
          Aún no se puede cerrar la jornada.
        </Text>
      ) : null}
      {preview.canClose && !model.canCloseDay ? (
        <Text className="text-xs text-mp-muted">
          Tu cuenta no tiene permiso para cerrar la jornada.
        </Text>
      ) : null}
      {model.uncertain?.kind === "day" ? (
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

