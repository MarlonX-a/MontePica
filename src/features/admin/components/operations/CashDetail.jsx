import { Text, View } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import { Section } from '@/features/admin/components/operations/OperationsParts';
import CashPreview from '@/features/admin/components/operations/CashPreview';
import { CashClosure } from '@/features/admin/components/operations/Closures';

function CashConfirmation({ model, counted, reason, confirmation }) {
  return (
    <Section title="Confirmar cierre de caja">
      <Text className="mb-2 text-xs leading-5 text-mp-ink">
        Se registrará un cierre inmutable con el conteo indicado. Se volverán a
        comprobar los bloqueos y el saldo antes de cerrar.
      </Text>
      <Button
        disabled={model.busy || model.uncertain}
        onPress={async () => {
          const done = await model.closeCash(counted, reason);
          if (done) confirmation.close();
        }}
      >
        Confirmar cierre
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

export default function CashDetail({ model, form, confirmation, onPrepare }) {
  const { selectedCash } = model;
  return (
    <>
      <View className="mb-2 flex-row gap-2">
        <Button
          disabled={model.loading || model.busy}
          onPress={() => model.loadCash(selectedCash, 1)}
        >
          Actualizar caja
        </Button>
        <Button
          disabled={model.busy || model.uncertain}
          onPress={() => {
            model.clearSelection();
            confirmation.close();
          }}
        >
          Cerrar detalle
        </Button>
      </View>
      {selectedCash.status === 'open' ? (
        <>
          <CashPreview model={model} {...form} />
          {confirmation.open ? (
            <CashConfirmation
              model={model}
              counted={form.counted}
              reason={form.reason}
              confirmation={confirmation}
            />
          ) : (
            <Button
              disabled={
                model.busy || model.uncertain || !model.cashPreview?.canClose
              }
              onPress={onPrepare}
            >
              Preparar confirmación de cierre
            </Button>
          )}
        </>
      ) : null}
      <CashClosure closure={model.cashClosure} />
    </>
  );
}
