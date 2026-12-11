import { Text, View } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import {
  Field,
  LabelValue,
  Section,
} from '@/features/admin/components/operations/OperationsParts';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';
import { formatMoney } from '@/shared/format/formatMoney';

export default function CurrentOperations({
  model,
  amount,
  setAmount,
  onCloseCash,
  onCloseDay,
}) {
  const day = model.current?.operatingDay;
  const cash = model.current?.cashRegister;
  return (
    <Section title="Jornada y caja actuales">
      <LabelValue
        label="Fecha operativa"
        value={formatBusinessDate(model.current?.businessDate, '—')}
      />
      <LabelValue
        label="Jornada"
        value={
          day
            ? `${day.status === 'open' ? 'Abierta' : 'Cerrada'} · ${formatBusinessDate(day.businessDate, 'sin fecha')}`
            : 'No abierta'
        }
      />
      <LabelValue
        label="Caja"
        value={
          cash
            ? `${cash.status === 'open' ? 'Abierta' : 'Cerrada'} · ${formatMoney(cash.openingCents)}`
            : 'Sin caja'
        }
      />
      {!day && model.canOpen ? (
        <Button disabled={model.busy} onPress={model.openDay}>
          {model.busy ? 'Abriendo…' : 'Abrir jornada de hoy'}
        </Button>
      ) : null}
      {day?.status === 'open' && !cash && model.canOpen ? (
        <View className="mt-3">
          <Field
            label="Fondo inicial (USD)"
            value={amount}
            onChange={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Button disabled={model.busy} onPress={() => model.openCash(amount)}>
            {model.busy ? 'Abriendo…' : 'Abrir caja'}
          </Button>
        </View>
      ) : null}
      {day?.status === 'open' &&
      cash?.status === 'open' &&
      model.canCloseCash ? (
        <Button disabled={model.busy} onPress={onCloseCash}>
          Revisar y cerrar caja
        </Button>
      ) : null}
      {day?.status === 'open' &&
      cash?.status === 'closed' &&
      model.canCloseDay ? (
        <Button disabled={model.busy} onPress={onCloseDay}>
          Revisar y cerrar jornada
        </Button>
      ) : null}
      {day && !model.canOpen ? (
        <Text className="text-xs text-mp-muted">
          Tu cuenta no tiene permiso para abrir jornada o caja.
        </Text>
      ) : null}
    </Section>
  );
}
