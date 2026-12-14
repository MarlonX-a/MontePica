import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, Text, View } from "react-native";
import { Button } from "@/features/admin/components/AdminUI";
import {
  Field,
  LabelValue,
} from "@/features/admin/components/operations/OperationsParts";
import CashPendingResolver from "@/features/admin/components/operations/CashPendingResolver";
import { getCurrentUser } from "@/shared/session/sessionStore";
import { formatMoney } from "@/shared/format/formatMoney";

const toCents = (text) =>
  Math.round(Number(String(text).replace(",", ".")) * 100);

// Closing a cash: how much should be there, how much there is, and why if they differ.
export default function CashCloser({ model, cash, onDone, onCancel }) {
  const [counted, setCounted] = useState("");
  const [reason, setReason] = useState("");
  const preview = model.selectedCash?.id === cash.id ? model.cashPreview : null;

  // Reloads on focus too: orders delivered or accounts charged elsewhere change what blocks the close.
  useFocusEffect(
    useCallback(() => {
      void model.loadCash({ ...cash, status: "open" }, 1);
      // Depending on cash itself would reload it on every render.
    }, [cash.id]),
  );

  // Prefills what should be there; it grows as pending accounts are collected.
  const expectedCents = preview?.expectedCents;
  useEffect(() => {
    if (Number.isFinite(expectedCents))
      setCounted((expectedCents / 100).toFixed(2));
  }, [expectedCents]);

  if (!preview)
    return (
      <Text className="mt-3 text-sm text-mp-muted">Calculando la caja…</Text>
    );

  const countedCents = toCents(counted);
  const difference = Number.isFinite(countedCents)
    ? countedCents - preview.expectedCents
    : 0;

  function confirm() {
    Alert.alert(
      "Cerrar caja",
      `Se registrará ${formatMoney(countedCents, preview.currency)} en efectivo. Este cierre no se puede deshacer.`,
      [
        { text: "Volver", style: "cancel" },
        {
          text: "Cerrar caja",
          style: "destructive",
          onPress: async () => {
            if (await model.closeCash(counted, reason)) onDone?.();
          },
        },
      ],
    );
  }

  return (
    <View className="mt-3 rounded-2xl bg-mp-mist p-4">
      <Text className="text-base font-bold text-mp-forest">
        Debería haber {formatMoney(preview.expectedCents, preview.currency)} en
        efectivo
      </Text>
      <LabelValue
        label="Fondo inicial"
        value={formatMoney(preview.openingCents, preview.currency)}
      />
      <LabelValue
        label="Cobros en efectivo"
        value={formatMoney(preview.cashIncomeCents, preview.currency)}
      />
      {preview.cashRefundsCents ? (
        <LabelValue
          label="Devoluciones en efectivo"
          value={`− ${formatMoney(preview.cashRefundsCents, preview.currency)}`}
        />
      ) : null}
      {!preview.canClose ? (
        <CashPendingResolver
          blockers={preview.blockers}
          permissions={getCurrentUser()?.permissions || []}
          onResolved={() => model.loadCash({ ...cash, status: "open" }, 1)}
        />
      ) : (
        <>
          <Field
            label="¿Cuánto efectivo hay? (USD)"
            value={counted}
            onChange={setCounted}
            keyboardType="decimal-pad"
            editable={model.canCloseCash && !model.busy && !model.uncertain}
          />
          {Math.abs(difference) >= 1 ? (
            <>
              <Text className="mb-2 text-sm font-semibold text-mp-red">
                {difference < 0 ? "Faltan" : "Sobran"}{" "}
                {formatMoney(Math.abs(difference), preview.currency)}
              </Text>
              <Field
                label="¿Por qué hay diferencia?"
                value={reason}
                onChange={setReason}
                placeholder="Ej.: se pagó al proveedor en efectivo"
                editable={model.canCloseCash && !model.busy && !model.uncertain}
              />
            </>
          ) : null}
          {model.canCloseCash ? (
            <Button
              disabled={model.busy || Boolean(model.uncertain)}
              onPress={confirm}
            >
              {model.busy ? "Cerrando…" : "Cerrar caja"}
            </Button>
          ) : (
            <Text className="text-sm text-mp-muted">
              Tu cuenta no puede cerrar la caja.
            </Text>
          )}
        </>
      )}
      {onCancel ? (
        <View className="mt-2">
          <Button secondary disabled={model.busy} onPress={onCancel}>
            Ahora no
          </Button>
        </View>
      ) : null}
    </View>
  );
}
