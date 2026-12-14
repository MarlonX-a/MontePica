// Turns the server's closing preview into what the owner must do, in plain words.
// Several counts describe the same records (an unfinished order also holds stock), so each
// group shows its largest count instead of a sum.

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const largest = (counts, kinds) =>
  Math.max(0, ...kinds.map((kind) => Number(counts?.[kind]) || 0));

const GROUPS = [
  {
    key: "orders",
    kinds: ["unfinishedOrders", "activeOrderReservations"],
    target: "orders",
    text: (count) =>
      `${plural(count, "pedido", "pedidos")} sin entregar ni cancelar`,
  },
  {
    key: "cancellations",
    kinds: ["pendingCancellations"],
    target: "orders",
    text: (count) =>
      `${plural(count, "cancelación", "cancelaciones")} por decidir`,
  },
  {
    key: "accounts",
    kinds: ["unsettledConsumption", "unsettledLocalConsumption", "pendingSettlements"],
    target: "billing",
    text: (count) => `${plural(count, "cuenta", "cuentas")} sin cobrar`,
  },
  {
    key: "transfers",
    kinds: ["pendingTransfers"],
    target: "transfers",
    text: (count) =>
      `${plural(count, "transferencia", "transferencias")} por revisar`,
  },
];

export function pendingSteps(counts) {
  const steps = GROUPS.map((group) => ({
    group,
    count: largest(counts, group.kinds),
  }))
    .filter(({ count }) => count > 0)
    .map(({ group, count }) => ({
      key: group.key,
      text: group.text(count),
      target: group.target,
    }));
  // The cash goes last: it can only be closed once the money of the day is settled.
  if (Number(counts?.openCash) > 0)
    steps.push({ key: "cash", text: "La caja sigue abierta", target: "cash" });
  else if (Number(counts?.cashWithoutClosure) > 0)
    steps.push({
      key: "cash",
      text: "La caja no tiene su cierre",
      target: "cash",
    });
  return steps;
}

const CLEANUP = [
  [
    "openVisits",
    (n) =>
      `Se ${n === 1 ? "cerrará" : "cerrarán"} ${plural(n, "mesa abierta", "mesas abiertas")}.`,
  ],
  [
    "approvedParticipants",
    (n) =>
      `${plural(n, "cliente", "clientes")} ${n === 1 ? "saldrá de su mesa" : "saldrán de sus mesas"}.`,
  ],
  [
    "pendingParticipants",
    (n) =>
      `Se ${n === 1 ? "rechazará" : "rechazarán"} ${plural(n, "solicitud para unirse a una mesa", "solicitudes para unirse a una mesa")}.`,
  ],
  [
    "unusedDeliveryRequests",
    (n) =>
      `Se ${n === 1 ? "cancelará" : "cancelarán"} ${plural(n, "solicitud de domicilio sin usar", "solicitudes de domicilio sin usar")}.`,
  ],
  [
    "pendingRedemptions",
    (n) =>
      `Se ${n === 1 ? "liberará" : "liberarán"} ${plural(n, "canje pendiente", "canjes pendientes")}.`,
  ],
];

// What closing the day does by itself, so the owner is not surprised.
export function cleanupSummary(actions) {
  return CLEANUP.filter(([key]) => Number(actions?.[key]) > 0).map(
    ([key, text]) => text(Number(actions[key])),
  );
}

// An open day whose date is not today: it blocks opening today until it is closed.
export function findPendingDay(days, today) {
  return (
    (days || []).find(
      (day) =>
        day.status === "open" &&
        String(day.businessDate || "").slice(0, 10) !== today,
    ) ?? null
  );
}
