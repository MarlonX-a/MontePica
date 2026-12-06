import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Box, CalendarCheck, PackageCheck, Plus } from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import {
  Button,
  Chips,
  Empty,
  Search,
  Stats,
} from '@/features/admin/components/AdminUI';
import {
  getCurrentOperatingState,
  getInventoryApiError,
  getOperatingInventory,
  openCurrentOperatingDay,
} from '@/features/admin/api/inventoryAdminApi';
import { getAdminCategories } from '@/features/admin/api/catalogAdminApi';
import { mapInventoryItem } from '@/features/admin/data/inventoryMapper';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';
import { getCurrentUser } from '@/shared/session/sessionStore';
import { countLabel } from '@/shared/text/countLabel';
import palette from '@/shared/theme/palette.json';

function InventoryRow({ item, onPress }) {
  const accessibilityLabel = item.initialized
    ? `Registrar movimiento de ${item.name}`
    : `Inicializar inventario de ${item.name}`;
  const categoryLabel = item.initialized ? item.category : 'Sin inicializar';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="min-h-11 mb-2 flex-row items-center rounded-xl bg-white px-3 py-3 active:opacity-70"
    >
      <View className="flex-1">
        <Text className="text-xs font-semibold text-mp-forest">
          {item.name}
        </Text>
        <Text className="mt-1 text-xs text-mp-muted">{categoryLabel}</Text>
      </View>
      <Text className="w-14 text-center text-xs text-mp-muted">
        {item.initialQuantity ?? '—'}
      </Text>
      <Text className="w-14 text-center text-xs font-bold text-mp-flag">
        {item.availableQuantity ?? '—'}
      </Text>
      <Text className="w-14 text-center text-xs font-semibold text-mp-forest">
        {item.reservedQuantity ?? '—'}
      </Text>
    </Pressable>
  );
}

function getInventorySubtitle(operatingDay, isOpen) {
  if (!operatingDay) return 'Sin jornada operativa para hoy';
  const dayState = isOpen ? 'Abierta' : 'Cerrada';
  return `Jornada ${formatBusinessDate(operatingDay.businessDate, 'sin fecha')} · ${dayState}`;
}

function getAddLabel(operatingDay, isOpen, canOpenDay) {
  if (isOpen) return 'Registrar movimiento';
  if (operatingDay) return 'Jornada cerrada';
  if (canOpenDay) return 'Abrir jornada';
  return 'Sin jornada';
}

function getAddAction(operatingDay, isOpen, canOpenDay, openDay) {
  if (isOpen) return () => router.push('/admin/movement');
  if (!operatingDay && canOpenDay) return openDay;
  return undefined;
}

function matchesFilter(item, filter) {
  if (filter === 'Todos') return true;
  if (filter === 'Pendientes') return !item.initialized;
  return item.categoryId === filter;
}

function InventoryList({
  items,
  categories,
  search,
  setSearch,
  filter,
  setFilter,
  isOpen,
  onSelectItem,
}) {
  const pendingCount = items.filter((item) => !item.initialized).length;
  const availableCount = items.reduce(
    (total, item) => total + (item.availableQuantity || 0),
    0,
  );
  const reservedCount = items.reduce(
    (total, item) => total + (item.reservedQuantity || 0),
    0,
  );
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const shown = items.filter((item) => {
    const matchesSearch = item.name
      .toLocaleLowerCase()
      .includes(normalizedSearch);
    return matchesSearch && matchesFilter(item, filter);
  });
  const filters = [
    { value: 'Todos', label: `Todos ${items.length}` },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
    { value: 'Pendientes', label: `Sin inicializar ${pendingCount}` },
  ];

  return (
    <>
      <Stats
        items={[
          {
            label: 'Disponibles',
            value: availableCount,
            tone: 'success',
            note: countLabel(items.length, 'producto', 'productos'),
            Icon: PackageCheck,
          },
          {
            label: 'Reservadas',
            value: reservedCount,
            tone: 'info',
            note: 'En la jornada actual',
            Icon: CalendarCheck,
          },
          {
            label: 'Pendientes',
            value: pendingCount,
            tone: 'warning',
            note: 'Sin inicializar',
            Icon: Box,
          },
        ]}
      />
      <View className="mb-3 flex-row gap-2">
        <View className="flex-1">
          <Search
            value={search}
            onChange={setSearch}
            placeholder="Buscar producto"
          />
        </View>
        {isOpen && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Registrar movimiento"
            onPress={() => router.push('/admin/movement')}
            className="h-12 flex-row items-center rounded-xl bg-mp-green px-3 active:opacity-80"
          >
            <Plus size={16} color={palette.white} />
            <Text className="ml-1 text-xs font-semibold text-white">
              Movimiento
            </Text>
          </Pressable>
        )}
      </View>
      <Chips items={filters} value={filter} onChange={setFilter} />
      <View className="mb-2 flex-row px-3">
        <Text className="flex-1 text-xs font-semibold uppercase text-mp-muted">
          Producto
        </Text>
        <Text className="w-14 text-center text-xs font-semibold uppercase text-mp-muted">
          Inicial
        </Text>
        <Text className="w-14 text-center text-xs font-semibold uppercase text-mp-muted">
          Disp.
        </Text>
        <Text className="w-14 text-center text-xs font-semibold uppercase text-mp-muted">
          Reserv.
        </Text>
      </View>
      {shown.map((item) => (
        <InventoryRow
          key={item.id}
          item={item}
          onPress={isOpen ? () => onSelectItem(item) : undefined}
        />
      ))}
      {shown.length === 0 && (
        <Empty>No hay productos para mostrar en este filtro.</Empty>
      )}
      {!isOpen && (
        <View className="mt-2 rounded-2xl bg-mp-sand px-4 py-3">
          <Text className="text-xs font-semibold text-mp-olive">
            La jornada está cerrada
          </Text>
          <Text className="mt-1 text-xs text-mp-olive">
            El inventario se puede consultar, pero no modificar.
          </Text>
        </View>
      )}
    </>
  );
}

function InventoryContent({
  loading,
  error,
  operatingDay,
  canOpenDay,
  opening,
  onOpenDay,
  onRetry,
  ...listProps
}) {
  if (loading) {
    return (
      <View className="items-center rounded-2xl bg-white px-5 py-10">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-xs text-mp-muted">
          Cargando inventario…
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="rounded-2xl bg-white p-5">
        <Text
          accessibilityRole="alert"
          className="mb-3 text-sm text-mp-green"
        >
          {error}
        </Text>
        <Button onPress={onRetry}>Reintentar</Button>
      </View>
    );
  }

  if (!operatingDay) {
    return (
      <View className="rounded-2xl bg-white p-5">
        <Text className="mb-2 text-sm font-semibold text-mp-forest">
          No hay una jornada abierta
        </Text>
        <Text className="mb-4 text-xs leading-5 text-mp-muted">
          Abre la jornada de hoy para consultar e inicializar las existencias.
        </Text>
        {canOpenDay ? (
          <Button onPress={onOpenDay}>
            {opening ? 'Abriendo jornada…' : 'Abrir jornada'}
          </Button>
        ) : (
          <Text className="text-xs text-mp-muted">
            Tu cuenta no tiene permiso para abrir la jornada.
          </Text>
        )}
      </View>
    );
  }

  return <InventoryList {...listProps} />;
}

export default function InventoryScreen() {
  const [operatingDay, setOperatingDay] = useState(null);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const canOpenDay = getCurrentUser()?.permissions?.includes('operations.open');
  const isOpen = operatingDay?.status === 'open';

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const state = await getCurrentOperatingState();
      setOperatingDay(state.operatingDay);
      if (!state.operatingDay) {
        setItems([]);
        setCategories([]);
        return;
      }

      const [inventory, apiCategories] = await Promise.all([
        getOperatingInventory(state.operatingDay.id),
        getAdminCategories(),
      ]);
      setCategories(apiCategories);
      setItems(inventory.map((item) => mapInventoryItem(item, apiCategories)));
    } catch (requestError) {
      setError(getInventoryApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  async function openDay() {
    setOpening(true);
    setError('');
    try {
      await openCurrentOperatingDay();
      await loadInventory();
    } catch (requestError) {
      setError(getInventoryApiError(requestError));
    } finally {
      setOpening(false);
    }
  }

  function goToMovement(item) {
    router.push({
      pathname: '/admin/movement',
      params: { dayId: operatingDay.id, productId: item.id },
    });
  }

  return (
    <AdminShell
      title="Inventario diario"
      subtitle={getInventorySubtitle(operatingDay, isOpen)}
      addLabel={getAddLabel(operatingDay, isOpen, canOpenDay)}
      onAdd={getAddAction(operatingDay, isOpen, canOpenDay, openDay)}
    >
      <InventoryContent
        loading={loading}
        error={error}
        operatingDay={operatingDay}
        canOpenDay={canOpenDay}
        opening={opening}
        onOpenDay={openDay}
        onRetry={loadInventory}
        items={items}
        categories={categories}
        search={search}
        setSearch={setSearch}
        filter={filter}
        setFilter={setFilter}
        isOpen={isOpen}
        onSelectItem={goToMovement}
      />
    </AdminShell>
  );
}
