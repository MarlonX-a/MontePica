import { getAdminAccount } from '@/features/admin/api/billingAdminApi';
import { getAdminOrder } from '@/features/admin/api/ordersAdminApi';
import { getVisitParticipants } from '@/features/admin/api/participantsAdminApi';
import { getAllAdminTables } from '@/features/admin/api/tablesAdminApi';
import { getAdminVisit } from '@/features/admin/api/visitsAdminApi';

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
      (account) => account.modality === 'local' && account.visitId,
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
      can('tables.read') ? loadTableCodes(signal) : new Map(),
      ...(can('visits.read')
        ? visitIds.map((id) => loadVisit(id, signal))
        : []),
      ...(can('participants.manage')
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

  async function loadParticipant(accountId, signal) {
    if (participantByAccount.has(accountId)) return;
    try {
      const account = await getAdminAccount(accountId, signal);
      participantByAccount.set(accountId, account.participantId);
    } catch {
      // Without the account the alias is omitted.
    }
  }

  // Orders carry visit and account ids; the account gives the participant (and its alias).
  async function resolveOrderPlaces(list, signal) {
    const accountIds = [
      ...new Set(
        list
          .filter((order) => order.modality === 'local' && order.accountId)
          .map((order) => order.accountId),
      ),
    ];
    if (can('accounts.read'))
      await Promise.all(accountIds.map((id) => loadParticipant(id, signal)));
    const withParticipants = list.map((order) => ({
      ...order,
      participantId: participantByAccount.get(order.accountId) ?? null,
    }));
    const places = await resolve(withParticipants, signal);
    return { orders: withParticipants, places };
  }

  async function loadOrder(orderId, signal) {
    if (orders.has(orderId)) return;
    try {
      orders.set(orderId, await getAdminOrder(orderId, signal));
    } catch {
      // Without the order the card shows only its amount and status.
    }
  }

  // Cancellations and refunds point to an order id; this loads each order once and maps it
  // to its place plus its total.
  async function resolveOrders(orderIds, signal) {
    if (!can('orders.read'))
      return {
        orders: new Map(),
        places: { tableCodeByVisit: new Map(), aliasByParticipant: new Map() },
      };
    const unique = [...new Set(orderIds)];
    await Promise.all(unique.map((id) => loadOrder(id, signal)));
    const result = await resolveOrderPlaces(
      unique.filter((id) => orders.has(id)).map((id) => orders.get(id)),
      signal,
    );
    return {
      orders: new Map(result.orders.map((order) => [order.id, order])),
      places: result.places,
    };
  }

  return { resolve, resolveOrders, resolveOrderPlaces };
}
