import { countLabel } from "../../../shared/text/countLabel.js";

export const TABLE_LIVE_FILTERS = [
  { value: "all", label: "Todas" },
  { value: "attention", label: "Atención" },
  { value: "occupied", label: "Ocupadas" },
  { value: "free", label: "Libres" },
  { value: "inactive", label: "Inactivas" },
];

const LIVE_STATES = {
  attention: { liveLabel: "Requiere atención", tone: "danger" },
  occupied: { liveLabel: "Ocupada", tone: "success" },
  free: { liveLabel: "Libre", tone: "neutral" },
  inactive: { liveLabel: "Inactiva", tone: "neutral" },
};

const SORT_ORDER = { attention: 0, occupied: 1, free: 1, inactive: 2 };
const collator = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base",
});

export function attentionText(attention) {
  if (!attention) return "";
  const parts = [];
  if (attention.pendingParticipants > 0)
    parts.push(
      countLabel(
        attention.pendingParticipants,
        "solicitud de ingreso",
        "solicitudes de ingreso",
      ),
    );
  if (attention.pendingOrders > 0)
    parts.push(
      countLabel(
        attention.pendingOrders,
        "pedido por confirmar",
        "pedidos por confirmar",
      ),
    );
  if (attention.billRequested) parts.push("Cuenta solicitada");
  return parts.join(" · ");
}

function liveStatus(table, item) {
  if (!table.active) return "inactive";
  if (!item) return table.openVisitId ? "occupied" : "free";
  if (item.needsAttention) return "attention";
  return item.status === "occupied" ? "occupied" : "free";
}

// `floor` is null while the live floor endpoint is unavailable; the open visit is then the
// only signal of occupancy, so attention cannot be shown.
export function mergeFloorIntoTables(tables, floor) {
  const byTable = new Map((floor || []).map((item) => [item.tableId, item]));
  return tables
    .map((table) => {
      const item = byTable.get(table.id);
      const live = liveStatus(table, item);
      return {
        ...table,
        live,
        ...LIVE_STATES[live],
        attentionText:
          live === "attention" ? attentionText(item?.attention) : "",
        totalCents: Number.isFinite(item?.totalCents) ? item.totalCents : null,
        openedAt: item?.openedAt ?? null,
      };
    })
    .sort(
      (a, b) =>
        SORT_ORDER[a.live] - SORT_ORDER[b.live] ||
        collator.compare(a.code, b.code),
    );
}

export function summarizeFloor(tables) {
  const count = (live) => tables.filter((table) => table.live === live).length;
  const attention = count("attention");
  return {
    free: count("free"),
    occupied: count("occupied") + attention,
    attention,
    inactive: count("inactive"),
  };
}

export function filterByLiveStatus(tables, filter) {
  if (filter === "occupied")
    return tables.filter(
      ({ live }) => live === "occupied" || live === "attention",
    );
  if (filter === "all" || !LIVE_STATES[filter]) return tables;
  return tables.filter(({ live }) => live === filter);
}
