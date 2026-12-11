import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router } from 'expo-router';
import AdminShell from '@/features/admin/components/AdminShell';
import { Chips } from '@/features/admin/components/AdminUI';
import ExpenseFormSheet from '@/features/admin/components/finance/ExpenseFormSheet';
import {
  CategoryBreakdown,
  Headline,
  Notice,
  SectionTitle,
  SeriesBars,
  TopProducts,
} from '@/features/admin/components/finance/FinanceParts';
import { FINANCE_PERIODS } from '@/features/admin/data/financePeriods';
import useFinanceSummary from '@/features/admin/hooks/useFinanceSummary';
import palette from '@/shared/theme/palette.json';

function SummaryBody({ model, period }) {
  const { summary } = model;
  if (model.loading && !summary) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm text-mp-muted">Calculando…</Text>
      </View>
    );
  }
  if (!summary) return <Notice tone="error">{model.error}</Notice>;
  return (
    <>
      {model.error ? <Notice tone="error">{model.error}</Notice> : null}
      <Headline summary={summary} />
      {summary.series.length > 1 ? (
        <>
          <SectionTitle>Ingresos y gastos</SectionTitle>
          <SeriesBars series={summary.series} currency={summary.currency} />
        </>
      ) : null}
      <SectionTitle>Gastos por categoría</SectionTitle>
      <CategoryBreakdown
        categories={summary.expensesByCategory}
        currency={summary.currency}
        onSeeAll={() =>
          router.push({ pathname: '/admin/expenses', params: { period } })
        }
      />
      <SectionTitle>Más vendidos</SectionTitle>
      <TopProducts products={summary.topProducts} currency={summary.currency} />
    </>
  );
}

export default function FinanceScreen() {
  const [period, setPeriod] = useState('today');
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const model = useFinanceSummary(period);

  function saved() {
    setFormOpen(false);
    setNotice('Gasto registrado.');
    void model.refresh();
  }

  return (
    <AdminShell
      title="Finanzas"
      addLabel="Registrar gasto"
      showAdd={!model.unavailable}
      onAdd={() => setFormOpen(true)}
    >
      <Chips
        items={FINANCE_PERIODS}
        value={period}
        onChange={(value) => {
          setNotice('');
          setPeriod(value);
        }}
      />
      {notice ? <Notice>{notice}</Notice> : null}
      <SummaryBody model={model} period={period} />
      <ExpenseFormSheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={saved}
      />
    </AdminShell>
  );
}
