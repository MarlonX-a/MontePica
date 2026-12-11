import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import {
  Field,
  Section,
} from '@/features/admin/components/operations/OperationsParts';
import { formatMoney } from '@/shared/format/formatMoney';
import { formatDateTime } from '@/shared/format/formatDateTime';

export default function CashHistory({ model, onSelectCash }) {
  const [dayFilter, setDayFilter] = useState('');
  const page = model.cashPage;
  if (!page) return null;
  return (
    <Section title="Cajas e historial">
      <Chips
        items={[
          { value: 'all', label: 'Todas' },
          { value: 'open', label: 'Abiertas' },
          { value: 'closed', label: 'Cerradas' },
        ]}
        value={model.cashStatus}
        onChange={(status) => model.loadCashPage(1, status)}
      />
      <Field
        label="Filtrar por código de jornada (opcional)"
        value={dayFilter}
        onChange={setDayFilter}
        editable={!model.busy}
        placeholder="Código de la jornada"
      />
      <View className="mb-3 flex-row gap-2">
        <Button
          disabled={model.loading || model.busy || model.uncertain}
          onPress={() =>
            model.loadCashPage(1, model.cashStatus, dayFilter.trim())
          }
        >
          Filtrar cajas
        </Button>
        <Button
          disabled={model.loading || model.busy || model.uncertain}
          onPress={() => {
            setDayFilter('');
            model.loadCashPage(1, model.cashStatus, '');
          }}
        >
          Quitar filtro
        </Button>
      </View>
      {!page.items?.length ? (
        <Text className="text-xs text-mp-muted">No hay cajas registradas.</Text>
      ) : null}
      {page.items?.map((cash) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Revisar caja ${cash.status === 'open' ? 'abierta' : 'cerrada'}`}
          disabled={model.busy || model.uncertain}
          key={cash.id}
          onPress={() => onSelectCash(cash)}
          className={`mb-2 rounded-xl bg-white p-3 ${model.uncertain ? 'opacity-50' : ''}`}
        >
          <Text className="text-xs font-bold text-mp-forest">
            Caja {cash.status === 'open' ? 'abierta' : 'cerrada'} ·{' '}
            {formatDateTime(cash.openedAt)}
          </Text>
          <Text className="mt-1 text-xs text-mp-muted">
            Jornada {cash.operatingDayId} · Fondo{' '}
            {formatMoney(cash.openingCents)}
          </Text>
        </Pressable>
      ))}
      <View className="flex-row gap-2">
        <Button
          disabled={model.loading || model.cashPageNumber <= 1}
          onPress={() => model.loadCashPage(model.cashPageNumber - 1)}
        >
          Anterior
        </Button>
        <Button
          disabled={model.loading || model.cashPageNumber * 20 >= page.total}
          onPress={() => model.loadCashPage(model.cashPageNumber + 1)}
        >
          Siguiente
        </Button>
      </View>
      <Text className="mt-2 text-center text-xs text-mp-muted">
        Página {model.cashPageNumber} · {page.total} cajas
      </Text>
    </Section>
  );
}
