import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { Button } from "@/features/admin/components/AdminUI";
import CashCloser from "@/features/admin/components/operations/CashCloser";
import DayCloser from "@/features/admin/components/operations/DayCloser";
import { Field } from "@/features/admin/components/operations/OperationsParts";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";
import { formatMoney } from "@/shared/format/formatMoney";
import palette from "@/shared/theme/palette.json";

const STEPS = ["Abrir jornada", "Abrir caja", "Cerrar caja", "Cerrar jornada"];

function stepIndex(day, cash) {
  if (!day) return 0;
  if (day.status === "closed") return STEPS.length;
  if (!cash) return 1;
  if (cash.status === "open") return 2;
  return 3;
}

function Steps({ done }) {
  return (
    <View className="mb-3 flex-row flex-wrap gap-2">
      {STEPS.map((label, index) => (
        <View
          key={label}
          className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${index < done ? "bg-mp-mist" : index === done ? "bg-mp-green" : "bg-white"}`}
        >
          {index < done ? <Check size={12} color={palette.green} /> : null}
          <Text
            className={`text-xs ${index === done ? "font-bold text-white" : "text-mp-forest"}`}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Today's day and cash as four steps; only the next one has a button.
export default function TodayCard({
  model,
  pendingDay,
  closeCashRequest,
}) {
  const [amount, setAmount] = useState("");
  const [closingCash, setClosingCash] = useState(Boolean(closeCashRequest));
  // Each tap on Inicio's "Cerrar caja" sends a new request, even if this screen stayed open.
  useEffect(() => {
    if (closeCashRequest) setClosingCash(true);
  }, [closeCashRequest]);
  const day = model.current?.operatingDay;
  const cash = model.current?.cashRegister;
  const done = stepIndex(day, cash);
  const pendingDate = formatBusinessDate(pendingDay?.businessDate, "anterior");

  let body = null;
  if (done === 0)
    body = pendingDay ? (
      <Text className="text-sm text-mp-ink">
        Primero cierra la jornada del {pendingDate}.
      </Text>
    ) : model.canOpen ? (
      <Button disabled={model.busy} onPress={model.openDay}>
        {model.busy ? "Abriendo…" : "Abrir jornada"}
      </Button>
    ) : null;
  else if (done === 1)
    body = model.canOpen ? (
      <>
        <Field
          label="Fondo inicial de la caja (USD)"
          value={amount}
          onChange={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <Button disabled={model.busy} onPress={() => model.openCash(amount)}>
          {model.busy ? "Abriendo…" : "Abrir caja"}
        </Button>
      </>
    ) : null;
  else if (done === 2)
    body = closingCash ? (
      <CashCloser
        // A new request from Inicio remounts it, so it recalculates the cash.
        key={closeCashRequest ?? "closer"}
        model={model}
        cash={{ id: cash.id, operatingDayId: day.id }}
        onCancel={() => setClosingCash(false)}
        onDone={() => setClosingCash(false)}
      />
    ) : (
      <>
        <Text className="mb-3 text-sm text-mp-ink">
          Caja abierta con {formatMoney(cash.openingAmountCents)} de fondo. Ciérrala
          al terminar el día.
        </Text>
        {model.canCloseCash ? (
          <Button disabled={model.busy} onPress={() => setClosingCash(true)}>
            Cerrar caja
          </Button>
        ) : null}
      </>
    );
  else if (done === 3)
    body = pendingDay ? (
      <Text className="text-sm text-mp-ink">
        Cierra primero la jornada del {pendingDate}.
      </Text>
    ) : (
      <DayCloser model={model} day={day} />
    );
  else
    body = (
      <Text className="text-sm text-mp-ink">
        La jornada de hoy ya está cerrada.
      </Text>
    );

  return (
    <View className="mb-4 rounded-2xl bg-white p-4">
      <Text className="mb-3 text-lg font-bold text-mp-forest">
        Hoy, {formatBusinessDate(model.current?.businessDate, "")}
      </Text>
      <Steps done={done} />
      {body}
    </View>
  );
}
