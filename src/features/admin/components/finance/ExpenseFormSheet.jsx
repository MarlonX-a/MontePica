import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import SheetModal from '@/features/admin/components/SheetModal';
import { Button, Chips } from '@/features/admin/components/AdminUI';
import { createExpense } from '@/features/admin/api/financeAdminApi';
import { toIsoDate } from '@/features/admin/data/financePeriods';
import {
  EXPENSE_CATEGORIES,
  MAX_DESCRIPTION_LENGTH,
  validateExpenseForm,
} from '@/features/admin/data/financeMapper';
import useIdempotentSubmit from '@/features/admin/hooks/useIdempotentSubmit';
import palette from '@/shared/theme/palette.json';

const DATE_CHOICES = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'other', label: 'Otra fecha' },
];

function dateFor(choice, typed) {
  const now = new Date();
  if (choice === 'today') return toIsoDate(now);
  if (choice === 'yesterday')
    return toIsoDate(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
    );
  return typed.trim();
}

function FieldError({ children }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" className="mt-1 text-sm text-mp-red">
      {children}
    </Text>
  );
}

function Label({ children }) {
  return (
    <Text className="mb-2 text-sm font-semibold text-mp-ink">{children}</Text>
  );
}

const inputClass =
  'min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest';

export default function ExpenseFormSheet({ visible, onClose, onSaved }) {
  const [category, setCategory] = useState('insumos');
  const [amount, setAmount] = useState('');
  const [dateChoice, setDateChoice] = useState('today');
  const [typedDate, setTypedDate] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const { busy, submit } = useIdempotentSubmit(createExpense);

  function reset() {
    setAmount('');
    setDescription('');
    setDateChoice('today');
    setTypedDate('');
    setErrors({});
    setSubmitError('');
  }

  async function save() {
    const validation = validateExpenseForm(
      { category, amount, date: dateFor(dateChoice, typedDate), description },
      toIsoDate(new Date()),
    );
    setErrors(validation.errors || {});
    setSubmitError('');
    if (validation.errors) return;
    const outcome = await submit(validation.body);
    if (outcome.ok) {
      reset();
      onSaved(outcome.result);
    } else if (outcome.error) {
      setSubmitError(outcome.error);
    }
  }

  function close() {
    if (busy) return;
    reset();
    onClose();
  }

  return (
    <SheetModal
      visible={visible}
      title="Registrar gasto"
      onClose={close}
      closeDisabled={busy}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Label>Categoría</Label>
          <Chips
            items={EXPENSE_CATEGORIES}
            value={category}
            onChange={setCategory}
          />
          <FieldError>{errors.category}</FieldError>

          <View className="mb-4 mt-2">
            <Label>Monto (USD)</Label>
            <View className="flex-row items-center rounded-xl border border-mp-line bg-white px-4">
              <Text className="mr-1 text-base text-mp-muted">$</Text>
              <TextInput
                accessibilityLabel="Monto en dólares"
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={palette.muted}
                className="min-h-12 flex-1 py-3 text-base text-mp-forest"
              />
            </View>
            <FieldError>{errors.amount}</FieldError>
          </View>

          <Label>Fecha</Label>
          <Chips
            items={DATE_CHOICES}
            value={dateChoice}
            onChange={setDateChoice}
          />
          {dateChoice === 'other' ? (
            <TextInput
              accessibilityLabel="Fecha del gasto, año, mes y día"
              value={typedDate}
              onChangeText={setTypedDate}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={palette.muted}
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
              className={inputClass}
            />
          ) : null}
          <FieldError>{errors.date}</FieldError>

          <View className="mb-4 mt-4">
            <Label>Nota (opcional)</Label>
            <TextInput
              accessibilityLabel="Nota del gasto"
              value={description}
              onChangeText={setDescription}
              maxLength={MAX_DESCRIPTION_LENGTH}
              placeholder="Ej.: limones del mercado"
              placeholderTextColor={palette.muted}
              className={inputClass}
            />
            <FieldError>{errors.description}</FieldError>
          </View>

          {submitError ? (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-sm text-mp-red"
            >
              {submitError}
            </Text>
          ) : null}
          <Button disabled={busy} onPress={() => void save()}>
            {busy ? 'Guardando…' : 'Guardar gasto'}
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SheetModal>
  );
}
