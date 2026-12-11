const STATUS_LABELS = {
  submitted: "Recibido",
  preparing: "En preparación",
  ready: "Listo",
  dispatched: "En camino",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
const UNKNOWN_STATUS_LABEL = "En proceso";

const DINE_IN_FLOW = ["submitted", "preparing", "ready", "delivered"];
const DELIVERY_FLOW = [
  "submitted",
  "preparing",
  "ready",
  "dispatched",
  "delivered",
];

const CHANGE_MESSAGES = {
  preparing: "¡Tu pedido ya se está preparando!",
  ready: "¡Tu pedido está listo!",
  dispatched: "Tu pedido va en camino.",
  delivered: "¡Pedido entregado! Buen provecho.",
  cancelled: "Tu pedido fue cancelado.",
};

export function orderStatusLabel(status) {
  return STATUS_LABELS[status] ?? UNKNOWN_STATUS_LABEL;
}

function stepState(index, currentIndex, isDelivered) {
  if (isDelivered || index < currentIndex) return "done";
  return index === currentIndex ? "current" : "upcoming";
}

// Delivery orders go through "dispatched"; dine-in orders go straight from ready to delivered.
export function getOrderSteps(order) {
  const flow = order?.modality === "delivery" ? DELIVERY_FLOW : DINE_IN_FLOW;
  const isCancelled = order?.status === "cancelled";
  const isDelivered = order?.status === "delivered";
  const currentIndex = isCancelled ? -1 : flow.indexOf(order?.status);
  return {
    steps: flow.map((status, index) => ({
      status,
      label: STATUS_LABELS[status],
      state: isCancelled
        ? "upcoming"
        : stepState(index, currentIndex, isDelivered),
    })),
    isCancelled,
    isFinished: isCancelled || isDelivered,
  };
}

// Only a real transition seen while the screen is open deserves a banner; the first load does not.
export function statusChangeMessage(previousStatus, nextStatus) {
  if (!previousStatus || previousStatus === nextStatus) return null;
  return CHANGE_MESSAGES[nextStatus] ?? null;
}

export function stepTimes(events) {
  const times = {};
  for (const event of events ?? []) {
    const known = times[event.newStatus];
    if (!known || new Date(event.occurredAt) > new Date(known)) {
      times[event.newStatus] = event.occurredAt;
    }
  }
  return times;
}
