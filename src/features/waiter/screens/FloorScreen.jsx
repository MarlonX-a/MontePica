import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Button,
  ButtonRow,
  MessageBanner,
} from '@/features/waiter/components/WaiterUI';
import useFloor, { refreshFloor } from '@/features/waiter/hooks/useFloor';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';

const TILE_STYLES = {
  free: {
    box: 'border border-mp-line bg-white',
    code: 'text-mp-muted',
    detail: 'text-mp-muted',
  },
  occupied: { box: 'bg-mp-green', code: 'text-white', detail: 'text-mp-mist' },
  attention: {
    box: 'border-2 border-mp-red bg-mp-green',
    code: 'text-white',
    detail: 'text-mp-mist',
  },
};

function tileLabel(table) {
  const parts = [`Mesa ${table.code}`, table.stateLabel, ...table.reasons];
  if (table.totalLabel) parts.push(`total ${table.totalLabel}`);
  return parts.join(', ');
}

function TableTile({ table, onPress }) {
  const style = TILE_STYLES[table.state];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tileLabel(table)}
      onPress={onPress}
      // Two columns with a gap: each tile takes just under half the row.
      style={{ width: '48.5%' }}
      className={`mb-3 min-h-32 rounded-2xl p-4 ${style.box}`}
    >
      <View className="flex-row items-start justify-between">
        <Text className={`text-xl font-bold ${style.code}`}>{table.code}</Text>
        {table.state === 'attention' ? (
          <View className="h-4 w-4 rounded-full border-2 border-white bg-mp-red" />
        ) : null}
      </View>
      <Text className={`mt-1 text-sm ${style.detail}`}>
        {table.state === 'free' ? 'Libre' : 'Ocupada'}
      </Text>
      {table.totalLabel ? (
        <Text className="mt-1 text-base font-semibold text-white">
          {table.totalLabel}
        </Text>
      ) : null}
      {table.reasons.length ? (
        <View className="mt-2 flex-row flex-wrap gap-1">
          {table.reasons.map((reason) => (
            <View key={reason} className="rounded-full bg-white px-2 py-0.5">
              <Text className="text-sm font-semibold text-mp-red">
                {reason}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function floorSummary(tables) {
  const attention = tables.filter(
    (table) => table.state === 'attention',
  ).length;
  const occupied = tables.filter((table) => table.state !== 'free').length;
  const parts = [];
  if (attention)
    parts.push(
      countLabel(attention, 'requiere atención', 'requieren atención'),
    );
  parts.push(countLabel(occupied, 'ocupada', 'ocupadas'));
  parts.push(countLabel(tables.length - occupied, 'libre', 'libres'));
  return parts.join(' · ');
}

export default function FloorScreen() {
  const router = useRouter();
  const floor = useFloor();
  const [refreshing, setRefreshing] = useState(false);

  if (!floor.loaded || (floor.error && !floor.tables.length)) {
    return (
      <View className="flex-1 items-center justify-center bg-mp-cream px-6">
        {floor.error ? (
          <>
            <Text
              accessibilityRole="alert"
              className="mb-2 text-center text-base text-mp-ink"
            >
              {floor.error}
            </Text>
            <ButtonRow>
              <Button
                label="Reintentar"
                tone="secondary"
                onPress={refreshFloor}
              />
            </ButtonRow>
          </>
        ) : (
          <ActivityIndicator
            accessibilityLabel="Cargando mesas"
            color={palette.green}
          />
        )}
      </View>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <MessageBanner
        message={floor.error ? { tone: 'error', text: floor.error } : null}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 32,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.green}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshFloor();
              setRefreshing(false);
            }}
          />
        }
      >
        {floor.tables.length ? (
          <>
            <Text className="mb-3 text-base text-mp-ink">
              {floorSummary(floor.tables)}
            </Text>
            <View className="flex-row flex-wrap justify-between">
              {floor.tables.map((table) => (
                <TableTile
                  key={table.id}
                  table={table}
                  onPress={() =>
                    router.push({
                      pathname: '/waiter/table/[tableId]',
                      params: { tableId: table.id, code: table.code },
                    })
                  }
                />
              ))}
            </View>
          </>
        ) : (
          <Text className="mt-8 text-center text-base text-mp-ink">
            No hay mesas activas. El administrador las crea desde Mesas.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
