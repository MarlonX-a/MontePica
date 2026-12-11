import { useCallback, useState } from "react";
import { Alert, Platform, Text, TextInput, View } from "react-native";
import { Button } from "@/features/admin/components/AdminUI";
import useAdminDeliveryRequests from "@/features/admin/hooks/useAdminDeliveryRequests";
import useLivePolling from "@/shared/hooks/useLivePolling";
import { formatMoney } from "@/shared/format/formatMoney";
import { countLabel } from "@/shared/text/countLabel";
import palette from "@/shared/theme/palette.json";

function confirm(title, message, onConfirm) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    { text: "Aprobar", onPress: onConfirm },
  ]);
}

function RequestCard({ item, model }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const locked = model.busy || Boolean(model.uncertain);
  return (
    <View className="mb-2 rounded-2xl bg-white p-4">
      <View className="flex-row justify-between gap-3">
        <Text className="flex-1 text-base font-semibold text-mp-forest">
          {item.recipientName}
        </Text>
        <Text className="text-sm text-mp-muted">
          Envío {formatMoney(item.shippingFeeCents, item.currency)}
        </Text>
      </View>
      <Text className="mt-1 text-sm text-mp-ink">{item.address}</Text>
      {item.references ? (
        <Text className="text-sm text-mp-muted">{item.references}</Text>
      ) : null}
      {model.canReview && rejecting ? (
        <View className="mt-3 gap-2">
          <TextInput
            accessibilityLabel="Motivo del rechazo"
            value={reason}
            onChangeText={setReason}
            maxLength={500}
            placeholder="Ej.: fuera de cobertura"
            placeholderTextColor={palette.muted}
            className="min-h-12 rounded-xl border border-mp-line bg-white px-4 py-3 text-base text-mp-forest"
          />
          <Button
            disabled={locked || !reason.trim()}
            onPress={() => void model.decide("reject", reason, false, item)}
          >
            Rechazar dirección
          </Button>
          <Button
            secondary
            disabled={locked}
            onPress={() => setRejecting(false)}
          >
            Volver
          </Button>
        </View>
      ) : null}
      {model.canReview && !rejecting ? (
        <View className="mt-3 flex-row gap-2">
          <View className="flex-1">
            <Button
              disabled={locked}
              onPress={() =>
                confirm(
                  "Aprobar dirección",
                  `${item.recipientName} podrá pedir a ${item.address}.`,
                  () => void model.decide("approve", "", false, item),
                )
              }
            >
              Aprobar
            </Button>
          </View>
          <View className="flex-1">
            <Button
              secondary
              disabled={locked}
              onPress={() => setRejecting(true)}
            >
              Rechazar
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Address requests waiting for approval, shown above delivery orders so they're decided
// where the delivery work happens.
export default function PendingDeliveryRequests({ permissions }) {
  const model = useAdminDeliveryRequests(
    permissions.includes("delivery.read"),
    permissions.includes("delivery.review"),
  );
  const refresh = useCallback(
    () => model.load(1, "pending", true),
    [model.load],
  );
  useLivePolling(refresh);
  if (
    !model.canRead ||
    (!model.items.length && !model.error && !model.uncertain)
  )
    return null;
  const uncertain = model.uncertain;
  return (
    <View className="mb-4">
      <Text
        accessibilityRole="header"
        className="mb-2 text-lg font-bold text-mp-forest"
      >
        {countLabel(
          model.total,
          "dirección por aprobar",
          "direcciones por aprobar",
        )}
      </Text>
      {model.error ? (
        <Text
          accessibilityRole="alert"
          className="mb-2 rounded-xl bg-mp-rose p-3 text-sm text-mp-red"
        >
          {model.error}
        </Text>
      ) : null}
      {model.notice ? (
        <Text className="mb-2 rounded-xl bg-mp-mist p-3 text-sm text-mp-forest">
          {model.notice}
        </Text>
      ) : null}
      {uncertain ? (
        <View className="mb-2 gap-2">
          <Button onPress={() => void model.reconcile()}>
            Consultar estado
          </Button>
          <Button
            secondary
            onPress={() =>
              void model.decide(uncertain.action, uncertain.reason, true, {
                id: uncertain.id,
                status: "pending",
              })
            }
          >
            Reintentar la misma decisión
          </Button>
        </View>
      ) : null}
      {model.items.map((item) => (
        <RequestCard key={item.id} item={item} model={model} />
      ))}
    </View>
  );
}
