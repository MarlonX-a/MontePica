import { mapStaffOrder } from "./tableDetail.js";

const UNKNOWN_TABLE = "Mesa sin identificar";

function byOldest(left, right) {
  return (left.submittedAt || "").localeCompare(right.submittedAt || "");
}

// Kitchen view across tables: what to confirm, what is cooking and what is ready to serve.
export function groupKitchenOrders(orders, { productNames, tables }) {
  const tableByVisit = new Map(
    tables
      .filter((table) => table.visitId)
      .map((table) => [table.visitId, table]),
  );
  const tickets = [...orders].sort(byOldest).map((order) => {
    const table = tableByVisit.get(order.visitId);
    const named = {
      ...order,
      items: (order.items || []).map((item) => ({
        ...item,
        productName: item.productName || productNames.get(item.productId),
      })),
    };
    return {
      ...mapStaffOrder(named),
      tableId: table?.id ?? null,
      tableCode: table?.code ?? null,
      heading: table ? `Mesa ${table.code}` : UNKNOWN_TABLE,
    };
  });
  return {
    toConfirm: tickets.filter(
      (ticket) => ticket.status === "submitted" && !ticket.createdByStaff,
    ),
    inKitchen: tickets.filter(
      (ticket) =>
        ticket.status === "preparing" ||
        (ticket.status === "submitted" && ticket.createdByStaff),
    ),
    ready: tickets.filter((ticket) => ticket.status === "ready"),
  };
}
