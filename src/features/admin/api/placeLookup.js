import { getAdminAccount } from "@/features/admin/api/billingAdminApi";
import { getCancellationOrder } from "@/features/admin/api/cancellationRefundsApi";
import { getVisitParticipants } from "@/features/admin/api/participantsAdminApi";
import { getAllAdminTables } from "@/features/admin/api/tablesAdminApi";
import { getAdminVisit } from "@/features/admin/api/visitsAdminApi";

// Accounts only carry visit and participant ids. This resolves them to the table code and
// the client's alias with the endpoints the admin already uses, caching what never changes
// (a visit's table). Each lookup is optional: without permission or on error the screen
// falls back to "Salón".
export function createPlaceLookup(permissions = []) {
  const can = (permission) => permissions.includes(permission);
  const tableIdByVisit = new Map();
  const aliasByParticipant = new Map();
  let tableCodes = null;

  async function loadTableCodes(signal) {
    if (!tableCodes) {
      tableCodes = getAllAdminTables(signal)
        .then(
          (tables) => new Map(tables.map((table) => [table.id, table.code])),
        )
        .catch(() => {
          tableCodes = null;
          return new Map();
        });
    }
    return tableCodes;
  }

  async function loadVisit(visitId, signal) {
    if (tableIdByVisit.has(visitId)) return;
    try {
      const visit = await getAdminVisit(visitId, signal);
      tableIdByVisit.set(visitId, visit.tableId);
    } catch {
      // Unknown table: the card shows "Salón".
    }
  }

  async function loadAliases(visitId, signal) {
    try {
      const page = await getVisitParticipants(
        visitId,
        { page: 1, limit: 100 },
        signal,
      );
      (page.items || []).forEach((participant) =>
        aliasByParticipant.set(participant.id, participant.alias),
      );
    } catch {
      // Without participants.manage the alias is simply omitted.
    }
  }

  async function resolve(accounts, signal) {
    const local = accounts.filter(
      (account) => account.modality === "local" && account.visitId,
    );
    const visitIds = [...new Set(local.map((account) => account.visitId))];
    const missingAliases = new Set(
      local
        .filter(
          (account) =>
            account.participantId &&
            !aliasByParticipant.has(account.participantId),
        )
        .map((account) => account.visitId),
    );
    const [codes] = await Promise.all([
      can("tables.read") ? loadTableCodes(signal) : new Map(),
      ...(can("visits.read")
        ? visitIds.map((id) => loadVisit(id, signal))
        : []),
      ...(can("participants.manage")
        ? [...missingAliases].map((id) => loadAliases(id, signal))
        : []),
    ]);
    const tableCodeByVisit = new Map(
      visitIds
        .map((id) => [id, codes.get(tableIdByVisit.get(id))])
        .filter(([, code]) => code),
    );
    return {
      tableCodeByVisit,
      aliasByParticipant: new Map(aliasByParticipant),
    };
  }

  const orders = new Map();
  const participantByAccount = new Map();

  async function loadOrder(orderId, signal) {
    if (orders.has(orderId)) return;
    try {
      const order = await getCancellationOrder(orderId, signal);
      if (order.modality === "local" && order.accountId && can("accounts.read") && !participantByAccount.has(order.accountId)) {
        const account = await getAdminAccount(order.accountId, signal);
        participantByAccount.set(order.accountId, account.participantId);
      }
      orders.set(orderId, order);
    } catch {
      // Without the order the card shows only its amount and status.
    }
  }

  // Cancellations and refunds point to an order; this maps each order to its place
  // (`{ modality, visitId, participantId }`) plus its total, reusing `resolve`.
  async function resolveOrders(orderIds, signal) {
    if (!can("orders.read")) return { orders: new Map(), places: { tableCodeByVisit: new Map(), aliasByParticipant: new Map() } };
    const unique = [...new Set(orderIds)];
    await Promise.all(unique.map((id) => loadOrder(id, signal)));
    const found = new Map(
      unique
        .filter((id) => orders.has(id))
        .map((id) => {
          const order = orders.get(id);
          return [id, { ...order, participantId: participantByAccount.get(order.accountId) ?? null }];
        }),
    );
    const places = await resolve([...found.values()], signal);
    return { orders: found, places };
  }

  return { resolve, resolveOrders };
}
