import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Package,
  PackageMinus,
  QrCode,
  RefreshCw,
  Star,
  Truck,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import { billingReadPermissions } from '@/features/admin/data/adminMoreLinks';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';
import { Stats } from '@/features/admin/components/AdminUI';
import useAdminDashboard from '@/features/admin/hooks/useAdminDashboard';
import { formatMoney } from '@/shared/format/formatMoney';
import OperationsManagementPanel from '@/features/admin/components/OperationsManagementPanel';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';

const rewardsPermissions = ['points.read', 'points.configure', 'rewards.read', 'rewards.manage', 'redemptions.read', 'redemptions.manage'];

function QuickAction({ Icon, title, subtitle, href }) {
  return (
    <View className="w-48 shrink-0 px-1 pb-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${subtitle}`}
        onPress={() => router.push(href)}
        className="min-h-20 flex-row items-center rounded-2xl bg-white p-3 active:bg-mp-mist"
      >
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-mp-sand">
          <Icon size={20} color={palette.flag} strokeWidth={1.75} />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-mp-forest">{title}</Text>
          <Text className="mt-0.5 text-xs text-mp-muted">{subtitle}</Text>
        </View>
      </Pressable>
    </View>
  );
}

function Metric({ title, message }) {
  return (
    <View className="mb-3 rounded-xl bg-white p-3">
      <Text className="text-xs font-semibold text-mp-forest">{title}</Text>
      <Text className="mt-1 text-xs text-mp-muted">{message}</Text>
    </View>
  );
}

function getDayState({ permissions, errors, loading, day }) {
  if (!permissions.includes('operations.read')) return 'Sin permiso para consultar la jornada';
  if (errors.day) return errors.day;
  if (loading) return 'Consultando jornada…';
  if (!day) return 'No hay jornada abierta para la fecha operativa.';
  return day.status === 'closed' ? 'Jornada cerrada' : 'Jornada abierta';
}

function getCashLabel(cashRegister) {
  if (!cashRegister) return 'sin caja';
  return cashRegister.status === 'open' ? 'abierta' : 'cerrada';
}

function DayBanner({ state, cash }) {
  return (
    <View className="mb-3 flex-row items-center rounded-2xl bg-mp-green px-4 py-3">
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-white/15">
        <LayoutDashboard size={20} color={palette.white} strokeWidth={1.75} />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-white">{state}</Text>
        <Text className="mt-1 text-xs text-white/80">Caja: {cash}</Text>
      </View>
    </View>
  );
}

function LowStockNotice({ lowStock }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Revisar inventario"
      onPress={() => router.push('/admin/inventory')}
      className="min-h-14 flex-row items-center rounded-2xl bg-mp-sand px-4 py-3"
    >
      <View className="mr-3">
        <TriangleAlert size={22} color={palette.olive} />
      </View>
      <View className="flex-1">
        <Text className="text-xs font-semibold text-mp-olive">Inventario por revisar</Text>
        <Text className="mt-1 text-xs text-mp-olive">
          {countLabel(lowStock, 'producto', 'productos')} con existencia disponible baja.
        </Text>
      </View>
      <ChevronRight size={20} color={palette.olive} />
    </Pressable>
  );
}

function buildCards(data, inventory) {
  const activeOrders = data.activeOrders == null ? 'No disponible' : `${countLabel(data.activeOrders, 'activo', 'activos')} · ambas modalidades`;
  return [
    { label: 'Saldo de caja', value: data.cash ? formatMoney(data.cash.balanceCents, data.cash.currency) : '—', tone: 'success', note: data.cash ? 'Apertura, cobros y devoluciones' : 'Sin resumen disponible', Icon: Wallet },
    { label: 'Pedidos de la jornada', value: data.orders ?? '—', tone: 'info', note: activeOrders, Icon: ClipboardList },
    { label: 'Stock bajo', value: inventory?.lowStock ?? '—', tone: 'warning', note: inventory ? `${inventory.notInitialized} sin inicializar` : 'No disponible', Icon: PackageMinus },
    { label: 'Mesas con visita abierta', value: data.tables ?? '—', tone: 'neutral', note: 'No representa ocupación física', Icon: QrCode },
  ];
}

function buildActions(data, permissions) {
  const can = (list) => list.some((permission) => permissions.includes(permission));
  return [
    { show: can(['inventory.read']), Icon: Package, title: 'Inventario', subtitle: 'Revisar stock', href: '/admin/inventory' },
    { show: can(['tables.read']), Icon: QrCode, title: 'Mesas', subtitle: `${data.tables ?? '—'} con visita`, href: '/admin/tables' },
    { show: can(['delivery.read']), Icon: Truck, title: 'Domicilios', subtitle: 'Revisar solicitudes', href: '/admin/deliveries' },
    { show: can(billingReadPermissions), Icon: CreditCard, title: 'Cobros', subtitle: 'Cuentas y liquidaciones', href: '/admin/billing' },
    { show: can(rewardsPermissions), Icon: Star, title: 'Puntos', subtitle: 'Programa y recompensas', href: '/admin/rewards' },
    { show: true, Icon: Users, title: 'Usuarios', subtitle: 'Gestionar acceso', href: '/admin/users' },
  ].filter(({ show }) => show);
}

export default function DashboardScreen() {
  const { data, errors, loading, refreshing, refresh, permissions } = useAdminDashboard();
  const inventory = data.inventory;
  const dayState = getDayState({ permissions, errors, loading, day: data.day?.operatingDay });
  const date = formatBusinessDate(data.day?.businessDate, 'Fecha operativa no disponible');

  return (
    <AdminShell
      title="Panel administrativo"
      subtitle={date}
      showAdd={false}
      headerAction={{ Icon: RefreshCw, label: 'Actualizar panel', onPress: refresh, disabled: refreshing }}
    >
      <DayBanner state={dayState} cash={getCashLabel(data.day?.cashRegister)} />
      {loading && !data.day ? <Text className="mb-3 text-xs text-mp-muted">Cargando indicadores…</Text> : null}
      {Object.keys(errors).length ? <Metric title="Algunos datos no se actualizaron" message={Object.values(errors).join(' ')} /> : null}
      <Stats items={buildCards(data, inventory)} horizontal />
      <Text className="mb-3 mt-2 text-sm font-semibold text-mp-forest">Acciones rápidas</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 flex-grow-0" contentContainerStyle={{ alignItems: 'flex-start' }}>
        {buildActions(data, permissions).map((action) => (
          <QuickAction key={action.href} {...action} />
        ))}
      </ScrollView>
      {inventory?.lowStock > 0 ? <LowStockNotice lowStock={inventory.lowStock} /> : null}
      <OperationsManagementPanel permissions={permissions} />
    </AdminShell>
  );
}
