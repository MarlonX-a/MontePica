import { useState } from "react";
import { Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import { Button } from "@/features/admin/components/AdminUI";
import DayCloser from "@/features/admin/components/operations/DayCloser";
import { Field } from "@/features/admin/components/operations/OperationsParts";
import {
  getOperationsAdminError,
  openOperatingDayWithPendingDays,
} from "@/features/admin/api/operationsAdminApi";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";

// Lets an admin start today while the earlier day stays open; the reason goes to the audit log.
function OpenAnyway({ model, date, onOpened }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key] = useState(() => `open-pending-${Crypto.randomUUID()}`);

  async function submit() {
    if (!reason.trim()) {
      setError("Escribe por qué abres hoy sin cerrar la jornada anterior.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await openOperatingDayWithPendingDays(reason.trim(), key);
      await onOpened();
    } catch (failure) {
      setError(getOperationsAdminError(failure));
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <View className="mt-2">
        <Button secondary onPress={() => setOpen(true)}>
          Abrir la jornada de hoy
        </Button>
      </View>
    );
  return (
    <View className="mt-3 rounded-xl bg-white p-3">
      <Text className="mb-2 text-sm text-mp-ink">
        Podrás trabajar y cobrar lo pendiente en la caja de hoy. La jornada
        del {date} la cierras después.
      </Text>
      <Field
        label="¿Por qué la abres así?"
        value={reason}
        onChange={setReason}
        placeholder="Ej.: quedaron pedidos de prueba"
        editable={!busy}
      />
      {error ? (
        <Text accessibilityRole="alert" className="mb-2 text-sm text-mp-red">
          {error}
        </Text>
      ) : null}
      <Button disabled={busy || model.busy} onPress={submit}>
        {busy ? "Abriendo…" : "Abrir jornada de hoy"}
      </Button>
      <View className="mt-2">
        <Button secondary disabled={busy} onPress={() => setOpen(false)}>
          Cancelar
        </Button>
      </View>
    </View>
  );
}

// An earlier day left open: it blocks today until it is closed.
export default function PendingDayCard({
  model,
  day,
  canOpenAnyway,
  onChanged,
}) {
  const date = formatBusinessDate(day.businessDate, "anterior");
  return (
    <View className="mb-4 rounded-2xl bg-mp-green p-4">
      <Text className="text-lg font-bold text-white">
        La jornada del {date} quedó abierta
      </Text>
      <Text className="mt-1 text-sm text-white">
        Ciérrala para poder abrir la de hoy.
      </Text>
      <View className="mt-1 rounded-2xl bg-mp-cream p-3">
        <DayCloser model={model} day={day} onClosed={onChanged} />
      </View>
      {canOpenAnyway ? (
        <OpenAnyway model={model} date={date} onOpened={onChanged} />
      ) : null}
    </View>
  );
}
