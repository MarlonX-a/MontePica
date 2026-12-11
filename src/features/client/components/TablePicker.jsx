import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import {
  getTableAccessError,
  getTables,
} from '@/features/client/api/tableAccessApi';
import FailureMessage from '@/features/client/components/FailureMessage';
import { tableOptions } from '@/features/client/data/tableParticipation';
import palette from '@/shared/theme/palette.json';

const COLUMNS = 3;

function chunk(items, size) {
  const rows = [];
  for (let index = 0; index < items.length; index += size)
    rows.push(items.slice(index, index + size));
  return rows;
}

function TableTile({ table, selected, disabled, onPress }) {
  const isOccupied = table.status === 'occupied';
  let tone = 'border border-mp-line bg-white';
  if (isOccupied) tone = 'border border-mp-mist bg-mp-mist';
  if (selected) tone = 'border-2 border-mp-green bg-white';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={table.accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[76px] flex-1 items-center justify-center rounded-2xl px-2 active:opacity-80 ${tone}`}
    >
      {selected ? (
        <View className="absolute right-2 top-2 h-5 w-5 items-center justify-center rounded-full bg-mp-green">
          <Check size={12} color={palette.white} />
        </View>
      ) : null}
      <Text className="text-lg font-bold text-mp-forest">
        {table.tableCode}
      </Text>
      <Text
        className={`mt-0.5 text-xs ${isOccupied ? 'font-semibold text-mp-green' : 'text-mp-muted'}`}
      >
        {table.statusLabel}
      </Text>
    </Pressable>
  );
}

// Every active table in an equal three-column grid; occupied tables stay selectable for late arrivals.
export default function TablePicker({ selectedId, disabled, onSelect }) {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getTables(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setTables(tableOptions(items));
      })
      .catch((requestError) => {
        if (!controller.signal.aborted)
          setError(getTableAccessError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  if (loading)
    return <ActivityIndicator className="my-8" color={palette.green} />;
  if (error) {
    return (
      <FailureMessage
        message={error}
        actionLabel="Reintentar"
        onAction={() => setAttempt((value) => value + 1)}
      />
    );
  }
  if (!tables.length) {
    return (
      <Text className="my-6 text-base text-mp-forest">
        No hay mesas disponibles. Pide ayuda al mesero.
      </Text>
    );
  }
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
      {chunk(tables, COLUMNS).map((row) => (
        <View key={row[0].tableId} className="flex-row" style={{ gap: 10 }}>
          {row.map((table) => (
            <TableTile
              key={table.tableId}
              table={table}
              selected={table.tableId === selectedId}
              disabled={disabled}
              onPress={() => onSelect(table)}
            />
          ))}
          {Array.from({ length: COLUMNS - row.length }, (_, index) => (
            <View key={`filler-${index}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
