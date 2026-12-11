import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import AdminShell from '@/features/admin/components/AdminShell';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import ExpenseFormSheet from '@/features/admin/components/finance/ExpenseFormSheet';
import {
  ExpenseRow,
  Notice,
} from '@/features/admin/components/finance/FinanceParts';
import VoidExpenseSheet from '@/features/admin/components/finance/VoidExpenseSheet';
import { FINANCE_PERIODS } from '@/features/admin/data/financePeriods';
import useExpenses from '@/features/admin/hooks/useExpenses';
import palette from '@/shared/theme/palette.json';

const isKnownPeriod = (value) =>
  FINANCE_PERIODS.some((period) => period.value === value);

function ExpenseList({ model, onSelect }) {
  if (model.loading) {
    return (
      <View className="items-center rounded-2xl bg-white p-8">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-sm text-mp-muted">Cargando gastos…</Text>
      </View>
    );
  }
  if (model.error && !model.items.length) {
    return (
      <View className="rounded-2xl bg-white p-4">
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-ink">
          {model.error}
        </Text>
        {model.unavailable ? null : (
          <Button onPress={() => void model.reload()}>Reintentar</Button>
        )}
      </View>
    );
  }
  if (!model.items.length) {
    return (
      <Text className="rounded-2xl bg-white p-4 text-sm text-mp-muted">
        No hay gastos en este período.
      </Text>
    );
  }
  return (
    <>
      {model.items.map((expense) => (
        <ExpenseRow
          key={expense.id}
          expense={expense}
          onPress={() => onSelect(expense)}
        />
      ))}
      {model.hasMore ? (
        <Button secondary disabled={model.loadingMore} onPress={model.loadMore}>
          {model.loadingMore ? 'Cargando…' : 'Ver más'}
        </Button>
      ) : null}
    </>
  );
}

export default function ExpensesScreen() {
  const params = useLocalSearchParams();
  const [period, setPeriod] = useState(
    isKnownPeriod(params.period) ? params.period : 'today',
  );
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const model = useExpenses(period);

  function done(message) {
    setFormOpen(false);
    setSelected(null);
    setNotice(message);
    void model.reload();
  }

  return (
    <AdminShell
      title="Gastos"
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
      <ExpenseList model={model} onSelect={setSelected} />
      <ExpenseFormSheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => done('Gasto registrado.')}
      />
      <VoidExpenseSheet
        key={selected?.id}
        expense={selected}
        onClose={() => setSelected(null)}
        onVoided={() => done('Gasto anulado.')}
      />
    </AdminShell>
  );
}
