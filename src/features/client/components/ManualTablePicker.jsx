import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { getOpenTables, getTableAccessError } from '@/features/client/api/tableAccessApi';
import palette from '@/shared/theme/palette.json';

export default function ManualTablePicker({ onSelect, onBack }) {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getOpenTables(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setTables(items);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(getTableAccessError(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <View className="rounded-[24px] bg-mp-cream p-5">
      <Text className="text-lg font-bold text-mp-forest">Elige tu mesa</Text>
      <Text className="mt-1 text-xs leading-5 text-mp-muted">
        Busca el número que aparece en tu mesa. El mesero confirmará que estás ahí antes de que puedas pedir.
      </Text>
      {loading ? <ActivityIndicator className="mt-4" color={palette.green} /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" className="mt-3 text-xs text-mp-red">{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} className="min-h-[44px] justify-center self-start">
            <Text className="text-xs font-bold text-mp-green">Reintentar</Text>
          </Pressable>
        </>
      ) : null}
      {!loading && !error && !tables.length ? (
        <Text className="mt-4 text-sm leading-5 text-mp-forest">
          No hay mesas abiertas ahora. Pide al mesero que abra tu mesa e inténtalo de nuevo.
        </Text>
      ) : null}
      <View className="mt-3 flex-row flex-wrap" style={{ gap: 8 }}>
        {tables.map((table) => (
          <Pressable
            key={table.visitId}
            accessibilityRole="button"
            accessibilityLabel={`Mesa ${table.tableName || table.tableCode}`}
            onPress={() => onSelect(table)}
            className="min-h-[56px] min-w-[88px] items-center justify-center rounded-xl border border-mp-line bg-white px-4"
          >
            <Text className="text-base font-bold text-mp-forest">{table.tableCode}</Text>
            {table.tableName && table.tableName !== table.tableCode ? <Text className="text-xs text-mp-muted">{table.tableName}</Text> : null}
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={onBack} className="mt-3 min-h-[44px] justify-center self-start">
        <Text className="text-xs font-bold text-mp-green">Escanear el QR</Text>
      </Pressable>
    </View>
  );
}
