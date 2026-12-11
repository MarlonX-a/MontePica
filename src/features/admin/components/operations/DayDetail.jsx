import { Text } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import {
  LabelValue,
  Section,
} from '@/features/admin/components/operations/OperationsParts';
import DayClose from '@/features/admin/components/operations/DayClose';
import { DayClosure } from '@/features/admin/components/operations/Closures';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';

function DayConfirmation({ model, notes, confirmation }) {
  return (
    <Section title="Confirmar cierre de jornada">
      <Text className="mb-2 text-xs leading-5 text-mp-ink">
        Se ejecutarán las limpiezas descritas en la vista previa y se guardará
        el resumen inmutable. Verifica nuevamente los bloqueos antes de
        confirmar.
      </Text>
      <Button
        disabled={model.busy || model.uncertain}
        onPress={async () => {
          const done = await model.closeDay(notes);
          if (done) confirmation.close();
        }}
      >
        Confirmar cierre de jornada
      </Button>
      <Button
        disabled={model.busy || model.uncertain}
        onPress={confirmation.close}
      >
        Volver a revisar
      </Button>
    </Section>
  );
}

function DaySummary({ model, onReviewCash }) {
  const day = model.selectedDay;
  return (
    <Section title="Jornada consultada">
      <LabelValue
        label="Fecha operativa"
        value={formatBusinessDate(day.businessDate, '—')}
      />
      <LabelValue
        label="Estado"
        value={day.status === 'open' ? 'Abierta' : 'Cerrada'}
      />
      <LabelValue
        label="Caja vinculada"
        value={day.cashRegisterId || 'Sin caja'}
      />
      {day.cashRegisterId && day.cashStatus === 'open' ? (
        <Button disabled={model.loading} onPress={onReviewCash}>
          Revisar caja vinculada
        </Button>
      ) : null}
    </Section>
  );
}

export default function DayDetail({
  model,
  notes,
  setNotes,
  confirmation,
  onPrepare,
  onReviewCash,
}) {
  const canConfirm = model.dayPreview?.canClose && model.canCloseDay;
  return (
    <>
      <DaySummary model={model} onReviewCash={onReviewCash} />
      {model.selectedDay.status !== 'open' ? (
        <DayClosure closure={model.dayClosure} />
      ) : (
        <>
          <DayClose model={model} notes={notes} setNotes={setNotes} />
          {canConfirm && confirmation.open ? (
            <DayConfirmation
              model={model}
              notes={notes}
              confirmation={confirmation}
            />
          ) : null}
          {canConfirm && !confirmation.open ? (
            <Button
              disabled={model.busy || model.uncertain}
              onPress={onPrepare}
            >
              Preparar confirmación de cierre
            </Button>
          ) : null}
        </>
      )}
    </>
  );
}
