import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from "react-native";
import SheetModal from "@/features/admin/components/SheetModal";
import { Button } from "@/features/admin/components/AdminUI";
import { voidExpense } from "@/features/admin/api/financeAdminApi";
import {
  MAX_VOID_REASON_LENGTH,
  validateVoidReason,
} from "@/features/admin/data/financeMapper";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";
import useIdempotentSubmit from "@/features/admin/hooks/useIdempotentSubmit";
import { formatMoney } from "@/shared/format/formatMoney";
import palette from "@/shared/theme/palette.json";

const sendVoid = ({ id, reason }, key) => voidExpense(id, reason, key);

export default function VoidExpenseSheet({ expense, onClose, onVoided }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const { busy, submit } = useIdempotentSubmit(sendVoid);
  if (!expense) return null;

  async function confirm() {
    const validation = validateVoidReason(reason);
    setError(validation);
    if (validation) return;
    const outcome = await submit({ id: expense.id, reason: reason.trim() });
    if (outcome.ok) onVoided();
    else if (outcome.error) setError(outcome.error);
  }

  return (
    <SheetModal
      visible
      title="Anular gasto"
      onClose={onClose}
      closeDisabled={busy}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="mb-4 rounded-2xl bg-white p-4">
          <Text className="text-base font-semibold text-mp-forest">
            {expense.categoryLabel} · {formatMoney(expense.amountCents)}
          </Text>
          <Text className="mt-1 text-sm text-mp-muted">
            {formatBusinessDate(expense.date)}
            {expense.description ? ` · ${expense.description}` : ""}
          </Text>
        </View>
        <Text className="mb-2 text-sm font-semibold text-mp-ink">Motivo</Text>
        <TextInput
          accessibilityLabel="Motivo de la anulación"
          value={reason}
          onChangeText={setReason}
          maxLength={MAX_VOID_REASON_LENGTH}
          placeholder="Ej.: se registró dos veces"
          placeholderTextColor={palette.muted}
          className="mb-2 min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest"
        />
        <Text className="mb-3 text-sm text-mp-muted">
          El gasto anulado deja de restar en la ganancia y no se puede
          recuperar.
        </Text>
        {error ? (
          <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
            {error}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={() => void confirm()}>
          {busy ? "Anulando…" : "Confirmar anulación"}
        </Button>
      </KeyboardAvoidingView>
    </SheetModal>
  );
}
