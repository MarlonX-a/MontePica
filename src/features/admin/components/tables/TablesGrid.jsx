import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import {
  filterByLiveStatus,
  summarizeFloor,
  TABLE_LIVE_FILTERS,
} from '@/features/admin/data/tableFloorMapper';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';
import { tones } from '@/shared/theme/tones';

function TableTile({ table, onPress }) {
  const tone = tones[table.tone];
  const isAttention = table.live === 'attention';
  const description = [
    table.liveLabel,
    table.attentionText,
    table.totalCents ? formatMoney(table.totalCents) : '',
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mesa ${table.code}: ${description}`}
      onPress={onPress}
      className={`min-h-28 flex-1 rounded-2xl border bg-white p-4 active:bg-mp-mist ${isAttention ? 'border-mp-red' : 'border-mp-line'}`}
      style={{ opacity: table.live === 'inactive' ? 0.6 : 1 }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text
          numberOfLines={1}
          className="flex-1 text-lg font-bold text-mp-forest"
        >
          {table.code}
        </Text>
        {isAttention ? (
          <View className="h-3 w-3 rounded-full bg-mp-red" />
        ) : null}
      </View>
      <View
        className="mt-2 self-start rounded-full px-2 py-1"
        style={{ backgroundColor: tone.background }}
      >
        <Text className="text-xs font-semibold" style={{ color: tone.text }}>
          {table.liveLabel}
        </Text>
      </View>
      {table.totalCents ? (
        <Text className="mt-2 text-sm font-semibold text-mp-ink">
          {formatMoney(table.totalCents)}
        </Text>
      ) : null}
      {table.attentionText ? (
        <Text numberOfLines={2} className="mt-1 text-xs text-mp-red">
          {table.attentionText}
        </Text>
      ) : null}
    </Pressable>
  );
}

function filterLabel(filter, summary) {
  const count = {
    attention: summary.attention,
    occupied: summary.occupied,
    free: summary.free,
    inactive: summary.inactive,
  }[filter.value];
  return count === undefined ? filter.label : `${filter.label} (${count})`;
}

export default function TablesGrid({ model, onSelect }) {
  if (model.loading && !model.tables.length) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm text-mp-muted">Cargando mesas…</Text>
      </View>
    );
  }
  if (model.error && !model.tables.length) {
    return (
      <View className="rounded-2xl bg-white p-4">
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-ink">
          {model.error}
        </Text>
        <Button onPress={() => void model.reload()}>Reintentar</Button>
      </View>
    );
  }
  if (!model.tables.length) {
    return (
      <View className="items-center rounded-2xl bg-white px-5 py-10">
        <Text className="text-base font-semibold text-mp-forest">
          Aún no hay mesas
        </Text>
        <Text className="mt-1 text-center text-sm text-mp-muted">
          Crea la primera con el botón + para generar su QR.
        </Text>
      </View>
    );
  }
  const summary = summarizeFloor(model.tables);
  const shown = filterByLiveStatus(model.tables, model.filter);
  const rows = Array.from({ length: Math.ceil(shown.length / 2) }, (_, index) =>
    shown.slice(index * 2, index * 2 + 2),
  );
  return (
    <>
      <Chips
        items={TABLE_LIVE_FILTERS.map((filter) => ({
          value: filter.value,
          label: filterLabel(filter, summary),
        }))}
        value={model.filter}
        onChange={model.setFilter}
      />
      {shown.length ? null : (
        <Text className="mb-3 text-sm text-mp-muted">
          No hay mesas en este estado.
        </Text>
      )}
      {rows.map((row) => (
        <View key={row[0].id} className="mb-3 flex-row gap-3">
          {row.map((table) => (
            <TableTile
              key={table.id}
              table={table}
              onPress={() => onSelect(table)}
            />
          ))}
          {row.length === 1 ? <View className="flex-1" /> : null}
        </View>
      ))}
    </>
  );
}
