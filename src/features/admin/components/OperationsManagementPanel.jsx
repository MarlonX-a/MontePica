import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button } from "@/features/admin/components/AdminUI";
import useAdminOperationsManagement from "@/features/admin/hooks/useAdminOperationsManagement";
import CashDetail from "@/features/admin/components/operations/CashDetail";
import CashHistory from "@/features/admin/components/operations/CashHistory";
import CurrentOperations from "@/features/admin/components/operations/CurrentOperations";
import DayDetail from "@/features/admin/components/operations/DayDetail";
import OperatingDaysList from "@/features/admin/components/operations/OperatingDaysList";
import SettingsEditor from "@/features/admin/components/operations/SettingsEditor";
import useCloseConfirmation from "@/features/admin/components/operations/useCloseConfirmation";
import palette from "@/shared/theme/palette.json";

function StatusMessages({ model }) {
  return (
    <>
      {model.loading && !model.current ? (
        <ActivityIndicator className="mb-3" color={palette.green} />
      ) : null}
      {model.error ? (
        <Text accessibilityRole="alert" className="mb-2 rounded-xl bg-white p-3 text-xs text-mp-green">
          {model.error}
        </Text>
      ) : null}
      {model.notice ? (
        <Text accessibilityRole="alert" className="mb-2 rounded-xl bg-mp-mist p-3 text-xs text-mp-flag">
          {model.notice}
        </Text>
      ) : null}
    </>
  );
}

function useCashCloseForm(model) {
  const [counted, setCounted] = useState("");
  const [reason, setReason] = useState("");
  const confirmation = useCloseConfirmation(model.cashPreview);
  const reset = () => {
    setCounted("");
    setReason("");
    confirmation.close();
  };

  async function prepare() {
    if (!model.selectedCash || model.busy) return;
    const latestPreview = await model.loadCash(model.selectedCash, 1);
    if (!latestPreview || (!latestPreview.expectedCents && latestPreview.expectedCents !== 0)) return;
    if (counted.trim() === "") setCounted((latestPreview.expectedCents / 100).toFixed(2));
    confirmation.begin(latestPreview);
  }

  return { form: { counted, setCounted, reason, setReason }, confirmation, reset, prepare };
}

function useDayCloseForm(model) {
  const [notes, setNotes] = useState("");
  const confirmation = useCloseConfirmation(model.dayPreview);

  async function prepare() {
    if (!model.selectedDay || model.busy) return;
    const latest = await model.loadDay(model.selectedDay.id, 1);
    if (latest?.preview) confirmation.begin(latest.preview);
  }

  function select(id) {
    setNotes("");
    confirmation.close();
    model.loadDay(id);
  }

  return { notes, setNotes, confirmation, prepare, select };
}

export default function OperationsManagementPanel({ permissions }) {
  const model = useAdminOperationsManagement(permissions);
  const [openingAmount, setOpeningAmount] = useState("");
  const cash = useCashCloseForm(model);
  const day = useDayCloseForm(model);
  if (!model.canRead) return null;

  function selectCash(item, page) {
    cash.reset();
    model.loadCash(item, page);
  }

  function reviewLinkedCash() {
    const { selectedDay } = model;
    selectCash(
      {
        id: selectedDay.cashRegisterId,
        operatingDayId: selectedDay.id,
        status: "open",
        openingCents: model.current?.cashRegister?.openingCents,
      },
      1,
    );
  }

  return (
    <View className="mt-4">
      <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-mp-forest">
        Operación, caja y jornada
      </Text>
      <StatusMessages model={model} />
      <View className="mb-3 self-end">
        <Button disabled={model.loading || model.busy} onPress={model.refresh}>
          Actualizar estado operativo
        </Button>
      </View>
      <CurrentOperations model={model} amount={openingAmount} setAmount={setOpeningAmount} />
      <SettingsEditor model={model} />
      <CashHistory model={model} onSelectCash={(item) => selectCash(item)} />
      {model.selectedCash ? (
        <CashDetail model={model} form={cash.form} confirmation={cash.confirmation} onPrepare={cash.prepare} />
      ) : null}
      <OperatingDaysList onSelectDay={day.select} disabled={model.loading || model.busy || Boolean(model.uncertain)} selectedDay={model.selectedDay} current={model.current} />
      {model.selectedDay ? (
        <DayDetail
          model={model}
          notes={day.notes}
          setNotes={day.setNotes}
          confirmation={day.confirmation}
          onPrepare={day.prepare}
          onReviewCash={reviewLinkedCash}
        />
      ) : null}
    </View>
  );
}
