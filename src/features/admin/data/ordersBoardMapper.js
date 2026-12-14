export const ORDER_MODALITY_FILTERS = [
  { value: "all", label: "Todos" },
  { value: "local", label: "Salón" },
  { value: "delivery", label: "Domicilio" },
];

const STATUS_FILTERS = [
  { value: "", label: "Todos" },
  { value: "submitted", label: "Por confirmar" },
  { value: "preparing", label: "En cocina" },
  { value: "ready", label: "Listos" },
  { value: "dispatched", label: "En camino" },
  { value: "delivered", label: "Entregados" },
  { value: "cancelled", label: "Cancelados" },
];

// Table orders are never "en camino", so the chip only shows when delivery orders can appear.
export function statusFiltersFor(modality) {
  return modality === "local"
    ? STATUS_FILTERS.filter(({ value }) => value !== "dispatched")
    : STATUS_FILTERS;
}

const STATUSES = {
  submitted: { label: "Por confirmar", tone: "warning" },
  preparing: { label: "En cocina", tone: "info" },
  ready: { label: "Listo", tone: "success" },
  dispatched: { label: "En camino", tone: "info" },
  delivered: { label: "Entregado", tone: "neutral" },
  cancelled: { label: "Cancelado", tone: "danger" },
};

export function orderStatus(status) {
  return STATUSES[status] ?? { label: status, tone: "neutral" };
}

export function orderWho(order, { tableCode, alias, delivery } = {}) {
  if (order.modality === "delivery") {
    const place = [delivery?.recipientName, delivery?.address]
      .filter(Boolean)
      .join(", ");
    return place ? `Domicilio · ${place}` : "Domicilio";
  }
  if (!tableCode) return "Salón";
  return alias ? `${tableCode} · ${alias}` : tableCode;
}

const SUMMARY_PRODUCTS = 3;

export function itemsSummary(items, nameFor) {
  const lines = Array.isArray(items) ? items : [];
  if (!lines.length) return "Sin productos";
  const named = lines
    .slice(0, SUMMARY_PRODUCTS)
    .map(
      (item) => `${item.quantity} ${nameFor?.(item.productId) || "Producto"}`,
    );
  const rest = lines.length - SUMMARY_PRODUCTS;
  return `${named.join(", ")}${rest > 0 ? ` +${rest} más` : ""}`;
}

const MINUTE_MS = 60_000;

export function elapsedLabel(fromIso, now = new Date()) {
  const from = Date.parse(fromIso);
  if (!Number.isFinite(from)) return "";
  const minutes = Math.floor(Math.max(0, now.getTime() - from) / MINUTE_MS);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

// Table orders go ready → delivered; delivery orders go ready → dispatched → delivered.
// On an earlier day a table order cannot start preparing (the API needs today's visit), so
// an unstarted one is left to "Cancelar pedido".
export function nextOrderAction(order, permissions = [], { isPastDay = false } = {}) {
  if (!permissions.includes("orders.manage")) return null;
  if (order.status === "submitted" && isPastDay && order.modality !== "delivery")
    return null;
  if (order.status === "submitted")
    return { action: "start-preparation", label: "Iniciar preparación" };
  if (order.status === "preparing")
    return { action: "ready", label: "Marcar listo" };
  if (order.status === "ready" && order.modality === "delivery")
    return { action: "dispatch", label: "Enviar a domicilio" };
  if (order.status === "ready" || order.status === "dispatched")
    return { action: "deliver", label: "Marcar entregado" };
  return null;
}
