import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button } from "@/features/admin/components/AdminUI";
import CashCloser from "@/features/admin/components/operations/CashCloser";
import {
  cleanupSummary,
  pendingSteps,
} from "@/features/admin/data/dayCloseGuide";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";

const ACTIONS = {
  orders: "Ver pedidos",
  billing: "Ir a Cobros",
  transfers: "Revisar",
  cash: "Cerrar caja",
};

function goTo(target, day) {
  if (target === "orders")
    router.push({
      pathname: "/admin/orders",
      params: { dayId: day.id, date: day.businessDate },
    });
  else if (target === "billing") router.push("/admin/billing");
  else if (target === "transfers") router.push("/admin/deliveries");
}

// Everything needed to close one day: what is missing, a way to fix each item, and the close.
export default function DayCloser({ model, day, onClosed }) {
  const [closingCash, setClosingCash] = useState(false);
  const date = formatBusinessDate(day.businessDate, "anterior");
  const loaded = model.selectedDay?.id === day.id;
  const preview = loaded ? model.dayPreview : null;

  // Coming back from Pedidos or Cobros, the pending list must show what is left.
  useFocusEffect(
    useCallback(() => {
      if (model.current && !closingCash) void model.loadDay(day.id);
      // model.loadDay is stable; model.current only gates the first load.
    }, [day.id, Boolean(model.current), closingCash]),
  );

  if (!preview)
    return (
      <Text className="mt-3 text-sm text-mp-muted">Revisando la jornada…</Text>
    );

  const steps = pendingSteps(preview.counts);
  const cashRegisterId = model.selectedDay.cashRegisterId;
  // Money left from an earlier day is collected in today's cash: the API refuses it otherwise.
  const today = model.current;
  const mustOpenTodayCash =
    today?.operatingDay?.id !== day.id &&
    !(
      today?.operatingDay?.status === "open" &&
      today?.cashRegister?.status === "open"
    );
  const needsTodayCash = (step) =>
    mustOpenTodayCash &&
    (step.target === "billing" || step.target === "transfers");

  function confirmClose() {
    Alert.alert(
      `Cerrar jornada del ${date}`,
      [...cleanupSummary(preview.cleanupActions), "No se puede deshacer."].join(
        "\n",
      ),
      [
        { text: "Volver", style: "cancel" },
        {
          text: "Cerrar jornada",
          style: "destructive",
          onPress: async () => {
            if (await model.closeDay("")) onClosed?.();
          },
        },
      ],
    );
  }

  if (closingCash && cashRegisterId)
    return (
      <CashCloser
        model={model}
        cash={{ id: cashRegisterId, operatingDayId: day.id }}
        onCancel={() => setClosingCash(false)}
        onDone={() => setClosingCash(false)}
      />
    );

  if (steps.length)
    return (
      <View className="mt-3">
        <Text className="mb-2 text-sm text-mp-ink">Para cerrarla falta:</Text>
        {steps.map((step) => (
          <View
            key={step.key}
            className="mb-2 flex-row items-center gap-3 rounded-xl bg-white p-3"
          >
            <View className="flex-1">
              <Text className="text-sm text-mp-forest">{step.text}</Text>
              {needsTodayCash(step) ? (
                <Text className="mt-1 text-xs text-mp-muted">
                  Se cobran en la caja de hoy. Abre la jornada y la caja de hoy.
                </Text>
              ) : null}
            </View>
            {needsTodayCash(step) ||
            (step.target === "cash" && !cashRegisterId) ? null : (
              <Button
                secondary
                disabled={model.busy}
                onPress={() =>
                  step.target === "cash"
                    ? setClosingCash(true)
                    : goTo(step.target, day)
                }
              >
                {ACTIONS[step.target]}
              </Button>
            )}
          </View>
        ))}
      </View>
    );

  return (
    <View className="mt-3">
      <Text className="mb-2 text-sm text-mp-ink">
        Todo listo para cerrar la jornada.
      </Text>
      {model.canCloseDay ? (
        <Button
          disabled={model.busy || Boolean(model.uncertain)}
          onPress={confirmClose}
        >
          {model.busy ? "Cerrando…" : `Cerrar jornada del ${date}`}
        </Button>
      ) : (
        <Text className="text-sm text-mp-muted">
          Solo un administrador puede cerrar la jornada.
        </Text>
      )}
    </View>
  );
}
