import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import { Button, Search } from '@/features/admin/components/AdminUI';
import { getAdminClientPoints } from '@/features/admin/api/pointsRewardsAdminApi';
import {
  getAdminUsers,
  getUsersApiError,
} from '@/features/admin/api/usersAdminApi';
import { clientRow } from '@/features/admin/data/clientMapper';
import { getCurrentUser } from '@/shared/session/sessionStore';
import { countLabel } from '@/shared/text/countLabel';
import palette from '@/shared/theme/palette.json';

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

// Customers with their points. The API has no "last visit" per client yet, so the row
// shows contact and points; tapping opens their points history.
function useClients(search, canReadPoints) {
  const [state, setState] = useState({
    items: [],
    total: 0,
    page: 1,
    loading: true,
    error: '',
  });
  const [points, setPoints] = useState(new Map());
  const requestId = useRef(0);

  async function load(page) {
    const id = ++requestId.current;
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const result = await getAdminUsers({
        roleCode: 'client',
        search: search.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      });
      if (id !== requestId.current) return;
      const items = result.items || [];
      setState((current) => ({
        items: page === 1 ? items : [...current.items, ...items],
        total: result.total || 0,
        page,
        loading: false,
        error: '',
      }));
      if (!canReadPoints) return;
      const loaded = await Promise.all(
        items
          .filter((user) => user.clientId)
          .map((user) =>
            getAdminClientPoints(user.clientId).then(
              (balance) => [user.clientId, balance],
              () => null,
            ),
          ),
      );
      setPoints((current) => new Map([...current, ...loaded.filter(Boolean)]));
    } catch (error) {
      if (id === requestId.current)
        setState((current) => ({
          ...current,
          loading: false,
          error: getUsersApiError(error),
        }));
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => void load(1), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  return {
    ...state,
    points,
    loadMore: () => void load(state.page + 1),
    reload: () => void load(1),
  };
}

function ClientRow({ row, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.name}, ${row.contact}${row.points ? `, ${row.points}` : ''}`}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-16 flex-row items-center gap-3 border-b border-mp-line px-4 py-3 active:bg-mp-mist"
    >
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className={`text-base ${row.inactive ? 'text-mp-muted' : 'text-mp-forest'}`}
        >
          {row.name}
          {row.inactive ? ' · suspendido' : ''}
        </Text>
        <Text numberOfLines={1} className="text-sm text-mp-muted">
          {row.contact}
        </Text>
      </View>
      {row.points ? (
        <Text className="text-sm font-semibold text-mp-green">
          {row.points}
        </Text>
      ) : null}
      {onPress ? <ChevronRight size={20} color={palette.muted} /> : null}
    </Pressable>
  );
}

export default function ClientsScreen() {
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const canReadPoints = permissions.includes('points.read');
  const [search, setSearch] = useState('');
  const model = useClients(search, canReadPoints);

  return (
    <AdminShell
      title="Clientes"
      subtitle={
        model.loading ? '' : countLabel(model.total, 'cliente', 'clientes')
      }
      showAdd={false}
    >
      <Search
        value={search}
        onChange={setSearch}
        placeholder="Buscar por nombre, correo o teléfono"
      />
      {model.error ? (
        <View className="mb-3 rounded-2xl bg-white p-4">
          <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
            {model.error}
          </Text>
          <Button onPress={model.reload}>Reintentar</Button>
        </View>
      ) : null}
      {model.items.length ? (
        <View className="overflow-hidden rounded-2xl bg-white">
          {model.items.map((user) => (
            <ClientRow
              key={user.id}
              row={clientRow(user, model.points.get(user.clientId))}
              onPress={
                canReadPoints && user.clientId
                  ? () =>
                      router.push({
                        pathname: '/admin/rewards',
                        params: { clientId: user.clientId },
                      })
                  : undefined
              }
            />
          ))}
        </View>
      ) : null}
      {model.loading ? (
        <ActivityIndicator className="my-4" color={palette.green} />
      ) : null}
      {!model.loading && !model.error && !model.items.length ? (
        <Text className="rounded-2xl bg-white p-4 text-base text-mp-muted">
          {search
            ? 'Ningún cliente coincide.'
            : 'Aún no hay clientes registrados.'}
        </Text>
      ) : null}
      {!model.loading && model.items.length < model.total ? (
        <View className="mt-3">
          <Button secondary onPress={model.loadMore}>
            Ver más
          </Button>
        </View>
      ) : null}
    </AdminShell>
  );
}
