import { Alert, Text, View } from "react-native";
import { router } from "expo-router";
import { Button } from "@/features/admin/components/AdminUI";
import useCashPendingResolver from "@/features/admin/hooks/useCashPendingResolver";
import {
  accountSummary,
  resolutionTotals,
} from "@/features/admin/data/cashResolution";
import { formatMoney } from "@/shared/format/formatMoney";

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

// What still blocks the cash, table by table, with the action that clears it right here.
export default function CashPendingResolver({
  blockers,
  permissions,
  onResolved,
}) {
  const resolver = useCashPendingResolver(blockers, permissions, onResolved);
  const transfers = blockers?.pendingTransfers?.total || 0;
  const accounts = resolver.accounts;

  if (!accounts)
    return (
      <Text className="mt-3 text-sm text-mp-muted">
        {resolver.error || "Buscando lo pendiente…"}
      </Text>
    );

  const totals = resolutionTotals(accounts);
  const busy = Boolean(resolver.busyId);

  function confirmAll() {
    const lines = [
      totals.openOrders
        ? `Se marcarán ${plural(totals.openOrders, "pedido", "pedidos")} como entregados.`
        : null,
      totals.pendingCents
        ? `Se cobrarán ${formatMoney(totals.pendingCents)} en efectivo.`
        : null,
    ].filter(Boolean);
    Alert.alert("Resolver todo", lines.join("\n"), [
      { text: "Volver", style: "cancel" },
      { text: "Resolver todo", onPress: () => void resolver.resolveAll() },
    ]);
  }

  function confirmCancel(account, place) {
    Alert.alert(
      `Cancelar pedidos de ${place}`,
      "Los pedidos que no se entregaron se cancelarán y no se cobrarán.",
      [
        { text: "Volver", style: "cancel" },
        {
          text: "Cancelar pedidos",
          style: "destructive",
          onPress: () => void resolver.cancelOpenOrders(account),
        },
      ],
    );
  }

  return (
    <View className="mt-3">
      <Text className="mb-2 text-sm text-mp-ink">
        Antes de cerrar la caja falta resolver:
      </Text>
      {accounts.map((account) => {
        const summary = accountSummary(account);
        const place = resolver.placeOf(account);
        const isBusy =
          resolver.busyId === account.id || resolver.busyId === "all";
        return (
          <View key={account.id} className="mb-2 rounded-xl bg-white p-3">
            <Text className="text-sm font-semibold text-mp-forest">
              {place}
            </Text>
            <Text className="mb-2 text-sm text-mp-ink">
              {summary.text || "Listo"}
            </Text>
            <Button
              disabled={busy}
              onPress={() => void resolver.deliverAndCollect(account)}
            >
              {isBusy
                ? "Resolviendo…"
                : summary.openOrders && summary.pendingCents
                  ? `Entregar y cobrar ${formatMoney(summary.pendingCents)}`
                  : summary.openOrders
                    ? "Marcar entregado"
                    : `Cobrar ${formatMoney(summary.pendingCents)} en efectivo`}
            </Button>
            {summary.openOrders ? (
              <View className="mt-2">
                <Button
                  secondary
                  disabled={busy}
                  onPress={() => confirmCancel(account, place)}
                >
                  No se entregó: cancelar
                </Button>
              </View>
            ) : null}
          </View>
        );
      })}
      {transfers ? (
        <View className="mb-2 flex-row items-center gap-3 rounded-xl bg-white p-3">
          <Text className="flex-1 text-sm text-mp-forest">
            {plural(transfers, "transferencia", "transferencias")} por revisar
          </Text>
          <Button secondary onPress={() => router.push("/admin/billing")}>
            Revisar
          </Button>
        </View>
      ) : null}
      {resolver.error ? (
        <Text accessibilityRole="alert" className="mb-2 text-sm text-mp-red">
          {resolver.error}
        </Text>
      ) : null}
      {accounts.length > 1 ? (
        <Button disabled={busy} onPress={confirmAll}>
          {resolver.busyId === "all" ? "Resolviendo todo…" : "Resolver todo"}
        </Button>
      ) : null}
    </View>
  );
}
