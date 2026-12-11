import {
  getFloor,
  getFloorTable,
  getLocalOrders,
  getStaffProducts,
  getStaffTables,
  getStaffVisit,
  getVisitAccounts,
  getVisitOrders,
  getVisitParticipants,
} from '@/features/waiter/api/floorApi';
import {
  buildFallbackFloor,
  buildFallbackTableDetail,
} from '@/features/waiter/data/fallbackFloor';
import { ActionBlockedError } from '@/features/waiter/data/waiterErrors';
import { getSessionSnapshot } from '@/shared/session/sessionStore';

// Lookups that rarely change (product names, table codes, who sits at a visit) are cached
// per session so the 5 s polls do not repeat them.
const PRODUCTS_TTL_MS = 5 * 60 * 1000;
const TABLE_CODES_TTL_MS = 60 * 1000;
const PARTICIPANTS_TTL_MS = 30 * 1000;
const NEVER_EXPIRES = Number.POSITIVE_INFINITY;

const entries = new Map();
let cacheGeneration = null;

function cached(key, ttlMs, load) {
  const generation = getSessionSnapshot().generation;
  if (generation !== cacheGeneration) {
    cacheGeneration = generation;
    entries.clear();
  }
  const entry = entries.get(key);
  if (entry?.promise) return entry.promise;
  if (entry && Date.now() - entry.at < ttlMs)
    return Promise.resolve(entry.value);
  const promise = load().then(
    (value) => {
      entries.set(key, { value, at: Date.now() });
      return value;
    },
    (error) => {
      entries.delete(key);
      throw error;
    },
  );
  entries.set(key, { promise });
  return promise;
}

export const getProductNames = () =>
  cached('products', PRODUCTS_TTL_MS, async () => {
    const products = await getStaffProducts();
    return new Map(products.map((product) => [product.id, product.name]));
  });

const getTableCodes = () =>
  cached('tables', TABLE_CODES_TTL_MS, getStaffTables);

const getVisitTableId = (visitId) =>
  cached(
    `visit:${visitId}`,
    NEVER_EXPIRES,
    async () => (await getStaffVisit(visitId)).tableId,
  );

function getParticipants(visitId, { fresh = false } = {}) {
  if (fresh) entries.delete(`participants:${visitId}`);
  return cached(`participants:${visitId}`, PARTICIPANTS_TTL_MS, () =>
    getVisitParticipants(visitId),
  );
}

// Table and client names for kitchen tickets whose visit the floor does not describe.
export async function resolveVisitNames(orders, knownTables) {
  const knownVisits = new Set(
    knownTables.map((table) => table.visitId).filter(Boolean),
  );
  const visitIds = [
    ...new Set(orders.map((order) => order.visitId).filter(Boolean)),
  ];
  const aliasByAccount = new Map();
  const extraTables = [];
  await Promise.allSettled(
    visitIds.map(async (visitId) => {
      const accountIds = orders
        .filter((order) => order.visitId === visitId)
        .map((order) => order.accountId);
      let participants = await getParticipants(visitId);
      const hasAll = (list) =>
        accountIds.every((id) =>
          list.some((participant) => participant.account?.id === id),
        );
      // A client who joined after the cached lookup: refresh once.
      if (!hasAll(participants))
        participants = await getParticipants(visitId, { fresh: true });
      participants.forEach((participant) => {
        if (participant.account?.id)
          aliasByAccount.set(participant.account.id, participant.alias);
      });
      if (!knownVisits.has(visitId)) {
        const [tableId, tables] = await Promise.all([
          getVisitTableId(visitId),
          getTableCodes(),
        ]);
        const table = tables.find((candidate) => candidate.id === tableId);
        if (table)
          extraTables.push({ id: table.id, code: table.code, visitId });
      }
    }),
  );
  return { aliasByAccount, extraTables };
}

// While /admin/floor answers 404 the fallback is used, and the real endpoint is retried
// once a minute so the app switches to it as soon as it is deployed.
const FLOOR_RECHECK_MS = 60 * 1000;
let floorMissingAt = null;

async function fromFloorEndpoint(request, fallback) {
  if (
    floorMissingAt === null ||
    Date.now() - floorMissingAt > FLOOR_RECHECK_MS
  ) {
    try {
      const data = await request();
      floorMissingAt = null;
      return data;
    } catch (error) {
      if (error?.response?.status !== 404) throw error;
      floorMissingAt = Date.now();
    }
  }
  return fallback();
}

export const loadFloor = () => fromFloorEndpoint(getFloor, loadFallbackFloor);

export const loadTableDetail = (tableId, signal) =>
  fromFloorEndpoint(
    () => getFloorTable(tableId, signal),
    () => loadFallbackTable(tableId, signal),
  );

// Floor board from existing endpoints: always fresh, because entry requests must show at once.
async function loadFallbackFloor() {
  const [tables, submittedOrders] = await Promise.all([
    getStaffTables(),
    getLocalOrders('submitted'),
  ]);
  const openVisits = tables
    .filter((table) => table.active !== false && table.openVisitId)
    .map((table) => table.openVisitId);
  const participantLists = await Promise.all(
    openVisits.map((visitId) => getVisitParticipants(visitId)),
  );
  return buildFallbackFloor({
    tables,
    participantsByVisit: new Map(
      openVisits.map((visitId, index) => [visitId, participantLists[index]]),
    ),
    submittedOrders,
  });
}

async function loadFallbackTable(tableId, signal) {
  const tables = await getStaffTables(signal);
  const table = tables.find((candidate) => candidate.id === tableId);
  if (!table)
    throw new ActionBlockedError(
      'No encontramos esta mesa. Vuelve al tablero.',
    );
  if (!table.openVisitId) {
    return buildFallbackTableDetail({
      table,
      participants: [],
      orders: [],
      accounts: [],
      productNames: new Map(),
    });
  }
  const [participants, orders, accounts, productNames] = await Promise.all([
    getVisitParticipants(table.openVisitId, signal),
    getVisitOrders(table.openVisitId, signal),
    getVisitAccounts(table.openVisitId, signal),
    getProductNames(),
  ]);
  return buildFallbackTableDetail({
    table,
    participants,
    orders,
    accounts,
    productNames,
  });
}
