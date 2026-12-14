import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { RefreshCw } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import AdminShell from "@/features/admin/components/AdminShell";
import { Button } from "@/features/admin/components/AdminUI";
import useAdminOperationsManagement from "@/features/admin/hooks/useAdminOperationsManagement";
import {
  getOperationsAdminError,
  listOperatingDays,
} from "@/features/admin/api/operationsAdminApi";
import PendingDayCard from "@/features/admin/components/operations/PendingDayCard";
import TodayCard from "@/features/admin/components/operations/TodayCard";
import SettingsEditor from "@/features/admin/components/operations/SettingsEditor";
import { findPendingDay } from "@/features/admin/data/dayCloseGuide";
import { formatBusinessDate } from "@/features/admin/data/formatBusinessDate";
import palette from "@/shared/theme/palette.json";
import { getCurrentUser } from "@/shared/session/sessionStore";

const HISTORY_SIZE = 10;

function StatusMessages({ model }) {
  return (
    <>
      {model.loading && !model.current ? (
        <ActivityIndicator className="mb-3" color={palette.green} />
      ) : null}
      {model.error ? (
        <Text
          accessibilityRole="alert"
          className="mb-3 rounded-xl bg-mp-rose p-3 text-sm text-mp-red"
        >
          {model.error}
        </Text>
      ) : null}
      {model.notice ? (
        <Text
          accessibilityRole="alert"
          className="mb-3 rounded-xl bg-mp-mist p-3 text-sm text-mp-flag"
        >
          {model.notice}
        </Text>
      ) : null}
      {model.uncertain ? (
        <View className="mb-3 rounded-xl bg-white p-3">
          <Text className="mb-2 text-sm text-mp-ink">
            No sabemos si el cierre se guardó. Consulta antes de repetirlo.
          </Text>
          <Button disabled={model.busy} onPress={model.reconcile}>
            Consultar si se guardó
          </Button>
          <View className="mt-2">
            <Button
              secondary
              disabled={model.busy}
              onPress={model.retryUncertain}
            >
              Repetir el cierre
            </Button>
          </View>
        </View>
      ) : null}
    </>
  );
}

// Open days and the latest ones: finds the day left open and feeds the history.
function useDays(today, revision) {
  const [days, setDays] = useState({ open: [], recent: [], error: "" });
  useEffect(() => {
    if (!today) return undefined;
    const controller = new AbortController();
    Promise.all([
      listOperatingDays(
        { status: "open", page: 1, limit: 5 },
        controller.signal,
      ),
      listOperatingDays({ page: 1, limit: HISTORY_SIZE }, controller.signal),
    ])
      .then(([open, recent]) => {
        if (!controller.signal.aborted)
          setDays({ open: open.items, recent: recent.items, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setDays((current) => ({
            ...current,
            error: getOperationsAdminError(error),
          }));
      });
    return () => controller.abort();
  }, [today, revision]);
  return days;
}

function History({ days }) {
  if (!days.length) return null;
  return (
    <View className="mb-4 rounded-2xl bg-white p-4">
      <Text className="mb-2 text-base font-bold text-mp-forest">
        Últimas jornadas
      </Text>
      {days.map((day) => (
        <View
          key={day.id}
          className="min-h-11 flex-row items-center justify-between border-b border-mp-line py-2"
        >
          <Text className="text-sm text-mp-forest">
            {formatBusinessDate(day.businessDate, "Sin fecha")}
          </Text>
          <Text
            className={`text-sm ${day.status === "open" ? "font-semibold text-mp-red" : "text-mp-muted"}`}
          >
            {day.status === "open" ? "Abierta" : "Cerrada"}
          </Text>
        </View>
      ))}
    </View>
  );
}

// The owner's day in one place: what is left open, today's steps and the history.
export default function OperationsScreen() {
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const model = useAdminOperationsManagement(permissions);
  // Inicio's "Cerrar caja" lands here with the count already open.
  const { step, at } = useLocalSearchParams();
  const [revision, setRevision] = useState(0);
  const today = model.current?.businessDate;
  const days = useDays(
    today,
    `${revision}:${model.current?.operatingDay?.status}:${model.current?.cashRegister?.status}`,
  );
  const pendingDay = findPendingDay(days.open, today);

  const refreshAll = useCallback(async () => {
    await model.refresh();
    setRevision((value) => value + 1);
  }, [model]);

  if (!model.canRead) {
    return (
      <AdminShell title="Jornada y caja" showAdd={false}>
        <Text className="text-sm text-mp-muted">
          Tu cuenta no tiene permiso para ver la jornada.
        </Text>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Jornada y caja"
      showAdd={false}
      headerAction={{
        Icon: RefreshCw,
        label: "Actualizar",
        onPress: refreshAll,
        disabled: model.loading || model.busy,
      }}
    >
      <StatusMessages model={model} />
      {days.error ? (
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-red">
          {days.error}
        </Text>
      ) : null}
      {model.current && pendingDay ? (
        <PendingDayCard
          key={pendingDay.id}
          model={model}
          day={pendingDay}
          canOpenAnyway={
            !model.current.operatingDay &&
            permissions.includes("operations.openWithPendingDays")
          }
          onChanged={refreshAll}
        />
      ) : null}
      {model.current ? (
        <TodayCard
          model={model}
          pendingDay={pendingDay}
          closeCashRequest={step === "closeCash" ? at : undefined}
        />
      ) : null}
      <History days={days.recent} />
      <SettingsEditor model={model} />
    </AdminShell>
  );
}
