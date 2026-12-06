import { Text, TextInput, View } from "react-native";

export function Field({
  label,
  value,
  onChange,
  keyboardType = "default",
  editable = true,
  placeholder,
}) {
  return (
    <View className="mb-2">
      <Text className="mb-1 text-xs font-semibold text-mp-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        editable={editable}
        keyboardType={keyboardType}
        placeholder={placeholder}
        className="min-h-11 rounded-xl border border-mp-line bg-white px-3 text-xs text-mp-forest"
      />
    </View>
  );
}

export function Section({ title, children }) {
  return (
    <View className="mb-3 rounded-2xl bg-mp-sand p-4">
      <Text className="mb-3 text-base font-bold text-mp-forest">{title}</Text>
      {children}
    </View>
  );
}

export function LabelValue({ label, value }) {
  return (
    <View className="mb-2 flex-row justify-between gap-3">
      <Text className="flex-1 text-xs text-mp-muted">{label}</Text>
      <Text className="flex-1 text-right text-xs font-semibold text-mp-forest">
        {value ?? "—"}
      </Text>
    </View>
  );
}

export function BlockerList({ groups }) {
  const entries = Object.entries(groups || {});
  if (!entries.length)
    return (
      <Text className="text-xs text-mp-flag">No se reportan bloqueos.</Text>
    );
  return entries.map(([key, group]) => {
    const items = Array.isArray(group?.items) ? group.items : [];
    const total = group?.total ?? (Array.isArray(group) ? group.length : 0);
    return (
      <View key={key} className="mb-2 rounded-xl bg-white p-3">
        <Text className="text-xs font-semibold text-mp-forest">
          {operationLabel(key)}: {total}
        </Text>
        {items.map((item) => (
          <Text
            key={item.id}
            className="mt-1 text-xs leading-4 text-mp-muted"
          >
            {item.reason || item.id}
          </Text>
        ))}
      </View>
    );
  });
}

export function DayBlockers({ items }) {
  if (!items?.length)
    return (
      <Text className="text-xs text-mp-flag">
        No hay bloqueos para esta página.
      </Text>
    );
  return items.map((item) => (
    <View
      key={`${item.kind}-${item.resourceId}`}
      className="mb-2 rounded-xl bg-white p-3"
    >
      <Text className="text-xs font-semibold text-mp-forest">
        {item.kind}: {item.reason}
      </Text>
      <Text className="mt-1 text-xs text-mp-muted">{item.resourceId}</Text>
    </View>
  ));
}

const operationLabels = {
  pendingRedemptions: "Canjes pendientes que se liberarán",
  pendingParticipants: "Solicitudes pendientes que se cancelarán",
  approvedParticipants: "Participaciones aprobadas que finalizarán",
  openVisits: "Visitas abiertas que se cerrarán",
  unusedDeliveryRequests:
    "Solicitudes de domicilio sin entrega que se cancelarán",
  pendingSettlements: "Liquidaciones sin resolver",
  pendingTransfers: "Transferencias pendientes de revisión",
  unsettledLocalConsumption: "Consumos locales sin liquidar",
  activeOrderReservations: "Pedidos con inventario reservado",
  openCash: "Cajas abiertas",
  cashWithoutClosure: "Cajas sin conciliación",
  unfinishedOrders: "Pedidos sin entregar o cancelar",
  unsettledConsumption: "Consumos sin liquidación resuelta",
  pendingCancellations: "Cancelaciones pendientes de decisión",
};

export function operationLabel(key) {
  return operationLabels[key] || key;
}
