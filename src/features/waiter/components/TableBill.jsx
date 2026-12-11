import { useState } from "react";
import { Text, View } from "react-native";
import {
  Button,
  ButtonRow,
  Card,
  Chip,
  Field,
  ReasonForm,
  Section,
  Tag,
} from "@/features/waiter/components/WaiterUI";
import {
  cashChange,
  cashSuggestions,
  parseCashCents,
} from "@/features/waiter/data/cashChange";
import { QUICK_REASONS } from "@/features/waiter/data/reasons";
import {
  closeTable,
  collectCash,
  declineTransfer,
  verifyTransfer,
} from "@/features/waiter/hooks/tableOperations";
import { formatMoney } from "@/shared/format/formatMoney";

function AmountRow({ label, value, strong = false }) {
  return (
    <View className="flex-row justify-between py-0.5">
      <Text className="text-base text-mp-ink">{label}</Text>
      <Text
        className={`text-base ${strong ? "font-bold text-mp-forest" : "text-mp-ink"}`}
      >
        {value}
      </Text>
    </View>
  );
}

function CashForm({ account, actions, onClose }) {
  const [text, setText] = useState("");
  const receivedCents = parseCashCents(text);
  const change = cashChange(account.pendingCents, receivedCents);
  const busy = actions.busyId === account.id;
  let summary = "Escribe cuánto te entregó o elige un monto.";
  if (receivedCents !== null) {
    summary = change.isEnough
      ? `Cambio: ${formatMoney(change.changeCents)}`
      : `Faltan ${formatMoney(change.missingCents)}`;
  }
  return (
    <View className="mt-3 rounded-xl bg-mp-sand p-3">
      <Text className="text-base font-semibold text-mp-forest">
        ¿Cuánto recibiste?
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {cashSuggestions(account.pendingCents).map((cents) => (
          <Chip
            key={cents}
            label={formatMoney(cents)}
            selected={receivedCents === cents}
            onPress={() => setText((cents / 100).toFixed(2).replace(".", ","))}
          />
        ))}
      </View>
      <Field
        label="Efectivo recibido"
        value={text}
        onChangeText={setText}
        keyboardType="decimal-pad"
        placeholder="0,00"
      />
      <Text
        accessibilityLiveRegion="polite"
        className={`mt-2 text-lg font-bold ${receivedCents !== null && !change.isEnough ? "text-mp-red" : "text-mp-forest"}`}
      >
        {summary}
      </Text>
      <ButtonRow>
        <Button
          label="Volver"
          tone="secondary"
          disabled={busy}
          onPress={onClose}
        />
        <Button
          label="Registrar cobro"
          busy={busy}
          disabled={!change.isEnough || actions.isBusy}
          onPress={async () => {
            if (
              await actions.run(account.id, () =>
                collectCash(account, receivedCents),
              )
            )
              onClose();
          }}
        />
      </ButtonRow>
    </View>
  );
}

function AccountCard({ account, actions, form, setForm }) {
  const isCollecting = form?.id === account.id;
  return (
    <Card highlighted={account.billRequested && !account.isPaid}>
      <View className="flex-row items-center justify-between">
        <Text className="mr-2 flex-1 text-lg font-bold text-mp-forest">
          {account.alias}
        </Text>
        {account.isPaid ? <Tag label="Pagado" tone="info" /> : null}
        {!account.isPaid && account.billRequested ? (
          <Tag label="Pidió la cuenta" tone="alert" />
        ) : null}
      </View>
      <View className="mt-2">
        <AmountRow label="Consumo" value={account.totalLabel} />
        <AmountRow label="Pagado" value={account.paidLabel} />
        <AmountRow label="Pendiente" value={account.pendingLabel} strong />
      </View>
      {!account.isPaid && isCollecting ? (
        <CashForm
          account={account}
          actions={actions}
          onClose={() => setForm(null)}
        />
      ) : null}
      {!account.isPaid && !isCollecting ? (
        <ButtonRow>
          <Button
            label="Cobrar en efectivo"
            disabled={actions.isBusy}
            onPress={() => setForm({ id: account.id, kind: "cash" })}
          />
        </ButtonRow>
      ) : null}
    </Card>
  );
}

function TransferCard({ transfer, actions, form, setForm }) {
  const [reference, setReference] = useState("");
  const busy = actions.busyId === transfer.id;
  const isRejecting = form?.id === transfer.id;
  return (
    <Card highlighted>
      <View className="flex-row items-center justify-between">
        <Text className="mr-2 flex-1 text-lg font-bold text-mp-forest">
          {transfer.alias}
        </Text>
        <Tag label="Por verificar" tone="alert" />
      </View>
      <Text className="mt-1 text-base text-mp-ink">
        Transferencia de {transfer.amountLabel}
      </Text>
      {isRejecting ? (
        <ReasonForm
          title="Rechazar la transferencia"
          quickReasons={QUICK_REASONS.transfer}
          confirmLabel="Rechazar"
          busy={busy}
          onCancel={() => setForm(null)}
          onConfirm={async (reason) => {
            if (
              await actions.run(transfer.id, () =>
                declineTransfer(transfer, reason),
              )
            )
              setForm(null);
          }}
        />
      ) : (
        <>
          <Field
            label="Número de comprobante del banco"
            value={reference}
            onChangeText={setReference}
            maxLength={120}
            autoCapitalize="characters"
          />
          <ButtonRow>
            <Button
              label="Rechazar"
              tone="secondary"
              disabled={actions.isBusy}
              onPress={() =>
                setForm({ id: transfer.id, kind: "reject-transfer" })
              }
            />
            <Button
              label="Confirmar"
              busy={busy}
              disabled={!reference.trim() || actions.isBusy}
              onPress={() =>
                actions.run(transfer.id, () =>
                  verifyTransfer(transfer, reference),
                )
              }
            />
          </ButtonRow>
        </>
      )}
    </Card>
  );
}

export default function TableBill({ detail, actions, form, setForm }) {
  const { accounts, transfers } = detail;
  return (
    <>
      {transfers.length ? (
        <Section title="Transferencias por verificar" count={transfers.length}>
          {transfers.map((transfer) => (
            <TransferCard
              key={transfer.id}
              transfer={transfer}
              actions={actions}
              form={form}
              setForm={setForm}
            />
          ))}
        </Section>
      ) : null}
      {accounts.length ? (
        <Section title="Cuenta">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              actions={actions}
              form={form}
              setForm={setForm}
            />
          ))}
        </Section>
      ) : null}
      {detail.canClose ? (
        <Card>
          <Text className="text-base text-mp-ink">
            Todo está pagado y entregado.
          </Text>
          <ButtonRow>
            <Button
              label="Cerrar mesa"
              busy={actions.busyId === detail.visitId}
              disabled={actions.isBusy}
              onPress={() =>
                actions.run(detail.visitId, () => closeTable(detail.visitId))
              }
            />
          </ButtonRow>
        </Card>
      ) : null}
    </>
  );
}
