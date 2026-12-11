import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Button } from '@/features/admin/components/AdminUI';
import { cashChange } from '@/features/admin/data/billingMapper';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const inputClass =
  'min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest';
const MAX_REASON = 500;
const MAX_REFERENCE = 120;

function Input(props) {
  return (
    <TextInput
      placeholderTextColor={palette.muted}
      className={inputClass}
      {...props}
    />
  );
}

function TextAction({ label, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className="min-h-11 items-center justify-center"
    >
      <Text className="text-base font-semibold text-mp-green">{label}</Text>
    </Pressable>
  );
}

function CashForm({ totalCents, currency, model, onCancel }) {
  const [received, setReceived] = useState('');
  const change = cashChange(received, totalCents);
  const typed = received.trim() !== '';
  return (
    <View className="rounded-2xl bg-white p-4">
      <Text className="mb-2 text-sm font-semibold text-mp-ink">
        Efectivo recibido
      </Text>
      <Input
        accessibilityLabel="Efectivo recibido en dólares"
        value={received}
        onChangeText={setReceived}
        keyboardType="decimal-pad"
        placeholder={formatMoney(totalCents, currency)}
      />
      <Text
        className={`mt-2 text-base ${typed && change.error ? 'text-mp-red' : 'text-mp-forest'}`}
      >
        {typed && change.error
          ? change.error
          : `Vuelto: ${formatMoney(change.changeCents ?? 0, currency)}`}
      </Text>
      <View className="mt-3 gap-2">
        <Button
          disabled={model.busy || Boolean(change.error)}
          onPress={() => void model.collectCash(change.receivedCents)}
        >
          {model.busy
            ? 'Cobrando…'
            : `Confirmar cobro de ${formatMoney(totalCents, currency)}`}
        </Button>
        <TextAction label="Cancelar" onPress={onCancel} disabled={model.busy} />
      </View>
    </View>
  );
}

function TransferForm({ paymentId, model, onCancel }) {
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const normalized = reference.normalize('NFC').trim().toLocaleUpperCase('es');
  if (rejecting) {
    return (
      <View className="rounded-2xl bg-white p-4">
        <Text className="mb-2 text-sm font-semibold text-mp-ink">
          Motivo del rechazo
        </Text>
        <Input
          accessibilityLabel="Motivo del rechazo"
          value={reason}
          onChangeText={setReason}
          maxLength={MAX_REASON}
          placeholder="Ej.: no llegó a la cuenta"
        />
        <View className="mt-3 gap-2">
          <Button
            disabled={model.busy || !reason.trim()}
            onPress={() => void model.rejectTransfer(paymentId, reason.trim())}
          >
            {model.busy ? 'Rechazando…' : 'Rechazar transferencia'}
          </Button>
          <TextAction
            label="Volver"
            onPress={() => setRejecting(false)}
            disabled={model.busy}
          />
        </View>
      </View>
    );
  }
  return (
    <View className="rounded-2xl bg-white p-4">
      <Text className="mb-2 text-sm font-semibold text-mp-ink">
        Número de comprobante del banco
      </Text>
      <Input
        accessibilityLabel="Número de comprobante del banco"
        value={reference}
        onChangeText={setReference}
        maxLength={MAX_REFERENCE}
        autoCapitalize="characters"
      />
      <View className="mt-3 gap-2">
        <Button
          disabled={model.busy || !normalized}
          onPress={() => void model.confirmTransfer(paymentId, normalized)}
        >
          {model.busy ? 'Confirmando…' : 'Confirmar transferencia'}
        </Button>
        <TextAction
          label="No llegó, rechazar"
          onPress={() => setRejecting(true)}
          disabled={model.busy}
        />
        <TextAction label="Cancelar" onPress={onCancel} disabled={model.busy} />
      </View>
    </View>
  );
}

function ConfirmZero({ model, onCancel }) {
  return (
    <View className="rounded-2xl bg-white p-4">
      <Text className="mb-3 text-base text-mp-ink">
        La cuenta se cerrará sin registrar un pago.
      </Text>
      <Button
        disabled={model.busy}
        onPress={() => void model.closeWithoutCharge()}
      >
        {model.busy ? 'Cerrando…' : 'Cerrar cuenta'}
      </Button>
      <TextAction label="Cancelar" onPress={onCancel} disabled={model.busy} />
    </View>
  );
}

function CancelCharge({ model }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (!open)
    return (
      <TextAction
        label="Anular el cobro en curso"
        onPress={() => setOpen(true)}
        disabled={model.busy}
      />
    );
  return (
    <View className="mt-2 rounded-2xl bg-white p-4">
      <Text className="mb-2 text-sm text-mp-ink">
        El total se recalculará con los pedidos actuales. No se puede anular si
        hay una transferencia por verificar.
      </Text>
      <Input
        accessibilityLabel="Motivo para anular el cobro"
        value={reason}
        onChangeText={setReason}
        maxLength={MAX_REASON}
        placeholder="Motivo"
      />
      <View className="mt-3 gap-2">
        <Button
          secondary
          disabled={model.busy || !reason.trim()}
          onPress={() => void model.cancelCharge(reason.trim())}
        >
          Anular cobro
        </Button>
        <TextAction
          label="Volver"
          onPress={() => setOpen(false)}
          disabled={model.busy}
        />
      </View>
    </View>
  );
}

// One primary action per account state; the form opens in place after the first tap.
export default function AccountActions({
  account,
  action,
  model,
  canCancelCharge,
  onShowPayments,
}) {
  const [expanded, setExpanded] = useState(false);
  if (!action) return canCancelCharge ? <CancelCharge model={model} /> : null;
  const collapse = () => setExpanded(false);
  const totalCents =
    account.pendingSettlement?.totalCents ?? account.pendingCents;
  let form = null;
  if (expanded && action.kind === 'collect')
    form = (
      <CashForm
        totalCents={totalCents}
        currency={account.currency}
        model={model}
        onCancel={collapse}
      />
    );
  if (expanded && action.kind === 'verify')
    form = (
      <TransferForm
        paymentId={action.paymentId}
        model={model}
        onCancel={collapse}
      />
    );
  if (expanded && action.kind === 'closeZero')
    form = <ConfirmZero model={model} onCancel={collapse} />;
  return (
    <View className="mt-4">
      {form ?? (
        <Button
          disabled={model.busy}
          onPress={() =>
            action.kind === 'payments' ? onShowPayments() : setExpanded(true)
          }
        >
          {action.label}
        </Button>
      )}
      {canCancelCharge && !form ? <CancelCharge model={model} /> : null}
    </View>
  );
}
