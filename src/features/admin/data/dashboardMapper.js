import { formatBusinessDate } from "./formatBusinessDate.js";

const allowed = (permissions, permission, action) =>
  permissions.includes(permission) ? action : null;

// Operating state for the home card: where the day stands and the one next step.
// pendingDay is an earlier day still open: the API refuses to open today until it is closed.
export function getOperationStatus(
  current,
  permissions = [],
  pendingDay = null,
) {
  if (!current)
    return { title: "Jornada no disponible", detail: "", action: null };
  const day = current.operatingDay;
  const cash = current.cashRegister;
  if (!day && pendingDay) {
    const date = formatBusinessDate(pendingDay.businessDate, "anterior");
    return {
      title: `Jornada del ${date} sin cerrar`,
      detail: "Ciérrala para poder abrir la jornada de hoy.",
      action: allowed(permissions, "operations.closeDay", {
        kind: "closePendingDay",
        label: `Cerrar jornada del ${date}`,
      }),
    };
  }
  if (!day) {
    return {
      title: "Jornada sin abrir",
      detail: "Abre la jornada para recibir pedidos.",
      action: allowed(permissions, "operations.open", {
        kind: "openDay",
        label: "Abrir jornada",
      }),
    };
  }
  if (day.status === "closed")
    return {
      title: "Jornada cerrada",
      detail: "Hoy ya se cerró la jornada.",
      action: null,
    };
  if (!cash) {
    return {
      title: "Caja sin abrir",
      detail: "Abre la caja con el fondo inicial para cobrar.",
      action: allowed(permissions, "operations.open", {
        kind: "openCash",
        label: "Abrir caja",
      }),
    };
  }
  if (cash.status === "open") {
    return {
      title: "Jornada y caja abiertas",
      detail: "Al terminar el día, cierra la caja.",
      action: allowed(permissions, "operations.closeCash", {
        kind: "closeCash",
        label: "Cerrar caja",
      }),
    };
  }
  return {
    title: "Caja cerrada",
    detail: "Cierra la jornada para terminar el día.",
    action: allowed(permissions, "operations.closeDay", {
      kind: "close",
      label: "Cerrar jornada",
    }),
  };
}
