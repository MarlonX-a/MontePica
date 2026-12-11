import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import useAdminOperationsManagement from '@/features/admin/hooks/useAdminOperationsManagement';
import CashDetail from '@/features/admin/components/operations/CashDetail';
import CashHistory from '@/features/admin/components/operations/CashHistory';
import CurrentOperations from '@/features/admin/components/operations/CurrentOperations';
import DayDetail from '@/features/admin/components/operations/DayDetail';
import OperatingDaysList from '@/features/admin/components/operations/OperatingDaysList';
import SettingsEditor from '@/features/admin/components/operations/SettingsEditor';
import useCloseConfirmation from '@/features/admin/components/operations/useCloseConfirmation';
import palette from '@/shared/theme/palette.json';
import { getCurrentUser } from '@/shared/session/sessionStore';

function StatusMessages({ model }) {
  return (
    <>
      {model.loading && !model.current ? (
        <ActivityIndicator className="mb-3" color={palette.green} />
      ) : null}
      {model.error ? (
        <Text
          accessibilityRole="alert"
          className="mb-2 rounded-xl bg-white p-3 text-xs text-mp-green"
        >
          {model.error}
        </Text>
      ) : null}
      {model.notice ? (
        <Text
          accessibilityRole="alert"
          className="mb-2 rounded-xl bg-mp-mist p-3 text-xs text-mp-flag"
        >
          {model.notice}
        </Text>
      ) : null}
    </>
  );
}

function useCashCloseForm(model) {
  const [counted, setCounted] = useState('');
  const [reason, setReason] = useState('');
  const confirmation = useCloseConfirmation(model.cashPreview);
  const reset = () => {
    setCounted('');
    setReason('');
    confirmation.close();
  };

  async function prepare() {
    if (!model.selectedCash || model.busy) return;
    const latestPreview = await model.loadCash(model.selectedCash, 1);
    if (
      !latestPreview ||
      (!latestPreview.expectedCents && latestPreview.expectedCents !== 0)
    )
      return;
    if (counted.trim() === '')
      setCounted((latestPreview.expectedCents / 100).toFixed(2));
    confirmation.begin(latestPreview);
  }

  return {
    form: { counted, setCounted, reason, setReason },
    confirmation,
    reset,
    prepare,
  };
}

function useDayCloseForm(model) {
  const [notes, setNotes] = useState('');
  const confirmation = useCloseConfirmation(model.dayPreview);

  async function prepare() {
    if (!model.selectedDay || model.busy) return;
    const latest = await model.loadDay(model.selectedDay.id, 1);
    if (latest?.preview) confirmation.begin(latest.preview);
  }

  function select(id) {
    setNotes('');
    confirmation.close();
    model.loadDay(id);
  }

  return { notes, setNotes, confirmation, prepare, select };
}

// Day and cash management: open, close, history and operating settings.
export default function OperationsScreen() {
  const [permissions] = useState(() => getCurrentUser()?.permissions || []);
  const model = useAdminOperationsManagement(permissions);
  const [openingAmount, setOpeningAmount] = useState('');
  const cash = useCashCloseForm(model);
  const day = useDayCloseForm(model);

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
        status: 'open',
        openingCents: model.current?.cashRegister?.openingCents,
      },
      1,
    );
  }

  function reviewCurrentCash() {
    const { operatingDay, cashRegister } = model.current;
    selectCash(
      {
        ...cashRegister,
        operatingDayId: cashRegister.operatingDayId ?? operatingDay.id,
      },
      1,
    );
  }

  if (!model.canRead) {
    return (
      <AdminShell title="Jornada y caja" showAdd={false}>
        <Text className="text-sm text-mp-muted">
          Tu cuenta no tiene permiso para consultar la jornada.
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
        label: 'Actualizar jornada y caja',
        onPress: model.refresh,
        disabled: model.loading || model.busy,
      }}
    >
      <StatusMessages model={model} />
      <CurrentOperations
        model={model}
        amount={openingAmount}
        setAmount={setOpeningAmount}
        onCloseCash={reviewCurrentCash}
        onCloseDay={() => day.select(model.current.operatingDay.id)}
      />
      <CashHistory model={model} onSelectCash={(item) => selectCash(item)} />
      {model.selectedCash ? (
        <CashDetail
          model={model}
          form={cash.form}
          confirmation={cash.confirmation}
          onPrepare={cash.prepare}
        />
      ) : null}
      <OperatingDaysList
        onSelectDay={day.select}
        disabled={model.loading || model.busy || Boolean(model.uncertain)}
        selectedDay={model.selectedDay}
        current={model.current}
      />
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
      <SettingsEditor model={model} />
    </AdminShell>
  );
}
