import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { TableCard } from '@/features/admin/components/AdminCards';
import {
  Button,
  Chips,
  Empty,
  Search,
  Stats,
} from '@/features/admin/components/AdminUI';
import {
  filterAdminTables,
  TABLES_PAGE_SIZE,
} from '@/features/admin/data/adminTableMapper';
import { QrCode, Table } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';

const filters = ['Todas', 'Activas', 'Inactivas', 'Con visita', 'Sin visita'];

function PageButton({ label, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-11 justify-center rounded-xl bg-mp-sand px-3"
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <Text className="text-xs font-semibold text-mp-green">{label}</Text>
    </Pressable>
  );
}

function TableResults({
  tables,
  search,
  filter,
  page,
  setPage,
  onEdit,
  onVisit,
}) {
  const shown = filterAdminTables(tables, search, filter);
  const pages = Math.max(1, Math.ceil(shown.length / TABLES_PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * TABLES_PAGE_SIZE;
  const visible = shown.slice(start, start + TABLES_PAGE_SIZE);
  const rows = Array.from(
    { length: Math.ceil(visible.length / 2) },
    (_, index) => visible.slice(index * 2, index * 2 + 2),
  );
  if (tables.length === 0)
    return <Empty>Aún no hay mesas registradas.</Empty>;
  if (shown.length === 0)
    return <Empty>No hay mesas que coincidan con estos filtros.</Empty>;
  return (
    <>
      <Text className="mb-3 text-xs text-mp-muted">
        {start + 1}–{start + visible.length} de {countLabel(shown.length, 'mesa', 'mesas')}
      </Text>
      {rows.map((row) => (
        <View key={row[0].id} className="mb-3 flex-row items-stretch gap-3">
          {row.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              onEdit={onEdit ? () => onEdit(table) : undefined}
              onVisit={onVisit ? () => onVisit(table) : undefined}
            />
          ))}
          {row.length === 1 && <View className="flex-1" />}
        </View>
      ))}
      <View className="mt-2 flex-row items-center justify-between gap-2">
        <PageButton
          label="Anterior"
          disabled={currentPage === 1}
          onPress={() => setPage(currentPage - 1)}
        />
        <Text className="text-xs text-mp-muted">
          {currentPage} / {pages}
        </Text>
        <PageButton
          label="Siguiente"
          disabled={currentPage === pages}
          onPress={() => setPage(currentPage + 1)}
        />
      </View>
    </>
  );
}

export default function TablesList({ model }) {
  if (model.loading) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-xs text-mp-muted">Consultando mesas…</Text>
      </View>
    );
  }
  if (model.error) {
    return (
      <View className="rounded-2xl bg-white p-4">
        <Text accessibilityRole="alert" className="mb-3 text-xs text-mp-green">
          {model.error}
        </Text>
        <Button
          onPress={() => {
            void model.reload();
          }}
        >
          Reintentar
        </Button>
      </View>
    );
  }
  const active = model.tables.filter((table) => table.active).length;
  const visits = model.tables.filter((table) => table.openVisitId).length;
  return (
    <>
      <Stats
        items={[
          {
            label: 'Activas',
            value: active,
            tone: 'success',
            Icon: Table,
            note: countLabel(model.tables.length, 'mesa registrada', 'mesas registradas'),
          },
          {
            label: 'Con visita',
            value: visits,
            tone: 'warning',
            Icon: QrCode,
            note: 'Visitas abiertas',
          },
        ]}
      />
      <Search
        value={model.search}
        onChange={model.changeSearch}
        placeholder="Buscar por código de mesa"
      />
      <Chips
        items={filters}
        value={model.filter}
        onChange={model.changeFilter}
      />
      <TableResults
        tables={model.tables}
        search={model.search}
        filter={model.filter}
        page={model.page}
        setPage={model.setPage}
        onEdit={model.canManage ? model.openEdit : undefined}
        onVisit={model.openVisitDetails}
      />
    </>
  );
}
