import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import { buildAttentionItems } from '@/features/admin/data/attentionItems';
import { getOperationStatus } from '@/features/admin/data/dashboardMapper';
import { formatBusinessDate } from '@/features/admin/data/formatBusinessDate';
import useAdminDashboard from '@/features/admin/hooks/useAdminDashboard';
import useFinanceSummary from '@/features/admin/hooks/useFinanceSummary';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

function OperationCard({ status, opening, error, onAction }) {
  return (
    <View className="mb-3 rounded-2xl bg-mp-green p-4">
      <Text className="text-lg font-bold text-white">{status.title}</Text>
      {status.detail ? (
        <Text className="mt-1 text-sm text-white/80">{status.detail}</Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="mt-2 text-sm text-white">
          {error}
        </Text>
      ) : null}
      {status.action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={status.action.label}
          accessibilityState={{ disabled: opening }}
          disabled={opening}
          onPress={onAction}
          className="mt-4 min-h-12 items-center justify-center rounded-xl bg-white px-4 active:opacity-80"
        >
          {opening ? (
            <ActivityIndicator color={palette.green} />
          ) : (
            <Text className="text-base font-semibold text-mp-green">
              {status.action.label}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

function SummaryCard({ title, value, detail, alert, href, label }) {
  const content = (
    <>
      <View className="flex-1">
        <Text className="text-sm text-mp-muted">{title}</Text>
        <Text className="mt-1 text-xl font-bold text-mp-forest">{value}</Text>
        {detail ? (
          <Text
            className={`mt-1 text-sm ${alert ? 'text-mp-red' : 'text-mp-muted'}`}
          >
            {detail}
          </Text>
        ) : null}
      </View>
      {href ? <ChevronRight size={22} color={palette.muted} /> : null}
    </>
  );
  const className =
    'mb-3 min-h-20 flex-row items-center rounded-2xl bg-white p-4';
  if (!href) return <View className={className}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(href)}
      className={`${className} active:bg-mp-mist`}
    >
      {content}
    </Pressable>
  );
}

function salesCard(finance) {
  if (finance.unavailable)
    return { value: '—', detail: 'Finanzas todavía no está disponible.' };
  if (!finance.summary)
    return { value: finance.loading ? '…' : '—', detail: finance.error };
  const { totals, currency, isLoss } = finance.summary;
  return {
    value: formatMoney(totals.incomeCents, currency),
    detail: `${isLoss ? 'Pérdida' : 'Ganancia'}: ${formatMoney(totals.netCents, currency)}`,
    alert: isLoss,
  };
}

function AttentionList({ items, loaded }) {
  return (
    <View className="mt-2">
      <Text
        accessibilityRole="header"
        className="mb-2 text-lg font-bold text-mp-forest"
      >
        Requiere tu atención
      </Text>
      {items.length ? (
        <View className="overflow-hidden rounded-2xl bg-white">
          {items.map((item, index) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => router.push(item.href)}
              className={`min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-mp-mist ${index ? 'border-t border-mp-line' : ''}`}
            >
              <View className="h-2.5 w-2.5 rounded-full bg-mp-red" />
              <Text className="flex-1 text-base text-mp-forest">
                {item.label}
              </Text>
              <ChevronRight size={20} color={palette.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="rounded-2xl bg-white p-4 text-base text-mp-muted">
          {loaded ? 'Todo al día.' : 'Revisando…'}
        </Text>
      )}
    </View>
  );
}

export default function DashboardScreen() {
  const dashboard = useAdminDashboard();
  const finance = useFinanceSummary('today');
  const { data, errors, permissions } = dashboard;
  const status = getOperationStatus(
    data.current,
    permissions,
    data.pendingDay,
  );
  const sales = salesCard(finance);

  function runAction() {
    if (status.action?.kind === 'openDay') void dashboard.openDay();
    // "Cerrar caja" opens the count directly instead of a second "Cerrar caja" button.
    else if (status.action?.kind === 'closeCash')
      router.push({ pathname: '/admin/operations', params: { step: 'closeCash', at: String(Date.now()) } });
    else router.push('/admin/operations');
  }

  return (
    <AdminShell
      title="Inicio"
      subtitle={formatBusinessDate(data.current?.businessDate, 'Hoy')}
      showAdd={false}
    >
      {permissions.includes('operations.read') ? (
        <OperationCard
          status={
            errors.current ? { ...status, detail: errors.current } : status
          }
          opening={dashboard.opening}
          error={dashboard.actionError}
          onAction={runAction}
        />
      ) : null}
      <SummaryCard
        title="Ventas de hoy"
        {...sales}
        href="/admin/finance"
        label={`Ventas de hoy: ${sales.value}. Ver finanzas`}
      />
      <AttentionList
        items={buildAttentionItems(data.counts)}
        loaded={dashboard.loaded}
      />
    </AdminShell>
  );
}
