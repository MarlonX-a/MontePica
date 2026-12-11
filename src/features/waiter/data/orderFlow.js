const NEXT_ACTIONS = {
  submitted: {
    action: "start-preparation",
    label: "Confirmar e iniciar preparación",
    success: "Pedido confirmado. Ya está en preparación.",
  },
  preparing: {
    action: "ready",
    label: "Marcar listo",
    success: "Pedido listo para entregar.",
  },
  ready: {
    action: "deliver",
    label: "Marcar entregado",
    success: "Pedido entregado.",
  },
};

const STATUS_LABELS = {
  submitted: "Recibido",
  preparing: "En preparación",
  ready: "Listo",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

// The waiter already confirmed the orders they create, so those only need to start.
const START_STAFF_ORDER = {
  action: "start-preparation",
  label: "Iniciar preparación",
  success: "Pedido en preparación.",
};

export function nextOrderAction(status, { createdByStaff = false } = {}) {
  if (status === "submitted" && createdByStaff) return START_STAFF_ORDER;
  return NEXT_ACTIONS[status] ?? null;
}

export function orderStatusLabel(status) {
  return STATUS_LABELS[status] ?? "En curso";
}
