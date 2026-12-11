import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import { formatDateTime } from '@/shared/format/formatDateTime';
import {
  Field,
  LabelValue,
  Section,
} from '@/features/admin/components/operations/OperationsParts';

export default function SettingsEditor({ model }) {
  const [values, setValues] = useState(null);
  const [original, setOriginal] = useState(null);
  useEffect(() => {
    if (!model.settings || values) return;
    const next = {
      timeZone: model.settings.timeZone,
      openingTime: model.settings.openingTime,
      closingTime: model.settings.closingTime,
      localOrderEditSeconds: String(model.settings.localOrderEditSeconds),
    };
    setValues(next);
    setOriginal(next);
  }, [model.settings, values]);
  if (!model.settings || !values) return null;
  const change = (key, value) =>
    setValues((current) => ({ ...current, [key]: value }));
  async function save() {
    const seconds = Number(values.localOrderEditSeconds);
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 3600) {
      model.setError(
        'Los segundos para editar pedidos deben ser un entero de 0 a 3600.',
      );
      return;
    }
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.openingTime) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.closingTime)
    ) {
      model.setError('Las horas deben usar el formato HH:mm de 24 horas.');
      return;
    }
    try {
      new Intl.DateTimeFormat('es', { timeZone: values.timeZone }).format();
    } catch {
      model.setError(
        'Ingresa una zona horaria IANA válida, por ejemplo America/Guayaquil.',
      );
      return;
    }
    const done = await model.saveSettings({
      values: { ...values, localOrderEditSeconds: seconds },
      original,
      originalUpdatedAt: model.settings.updatedAt,
    });
    if (done && model.settings?.updatedAt) setOriginal(values);
  }
  return (
    <Section title="Configuración de operación">
      <LabelValue
        label="Actualizada"
        value={
          model.settings.updatedAt
            ? formatDateTime(model.settings.updatedAt)
            : '—'
        }
      />
      <Field
        label="Zona horaria IANA"
        value={values.timeZone}
        onChange={(value) => change('timeZone', value)}
        editable={model.canManageSettings && !model.busy && !model.uncertain}
        placeholder="America/Guayaquil"
      />
      <Field
        label="Hora de apertura (HH:mm)"
        value={values.openingTime}
        onChange={(value) => change('openingTime', value)}
        editable={model.canManageSettings && !model.busy && !model.uncertain}
        placeholder="09:00"
      />
      <Field
        label="Hora de cierre (HH:mm)"
        value={values.closingTime}
        onChange={(value) => change('closingTime', value)}
        editable={model.canManageSettings && !model.busy && !model.uncertain}
        placeholder="22:00"
      />
      <Field
        label="Ventana de edición de pedidos (segundos)"
        value={values.localOrderEditSeconds}
        onChange={(value) => change('localOrderEditSeconds', value)}
        keyboardType="number-pad"
        editable={model.canManageSettings && !model.busy && !model.uncertain}
      />
      {model.canManageSettings ? (
        <Button disabled={model.busy} onPress={save}>
          Guardar configuración
        </Button>
      ) : (
        <Text className="text-xs text-mp-muted">
          Tu cuenta puede consultar, pero no editar la configuración.
        </Text>
      )}
    </Section>
  );
}
