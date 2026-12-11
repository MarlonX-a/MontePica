import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFallbackFloor,
  buildFallbackTableDetail,
} from "./fallbackFloor.js";

const tables = [
  { id: "t1", code: "M1", active: true, openVisitId: null },
  { id: "t2", code: "M2", active: true, openVisitId: "v2" },
  { id: "t3", code: "M3", active: false, openVisitId: null },
];

function participant(id, status, overrides = {}) {
  return {
    id,
    visitId: "v2",
    alias: `Cliente ${id}`,
    status,
    accessMethod: "qr",
    requestedAt: "2026-12-11T18:00:00Z",
    account: { id: `acc-${id}` },
    ...overrides,
  };
}

test("the fallback board lists active tables with the floor contract shape", () => {
  const floor = buildFallbackFloor({
    tables,
    participantsByVisit: new Map(),
    submittedOrders: [],
  });

  assert.deepEqual(
    floor.items.map((item) => item.tableCode),
    ["M1", "M2"],
  );
  assert.deepEqual(floor.items[0], {
    tableId: "t1",
    tableCode: "M1",
    status: "free",
    needsAttention: false,
    attention: {
      pendingParticipants: 0,
      pendingOrders: 0,
      billRequested: false,
    },
    visitId: null,
    openedAt: null,
    totalCents: null,
    pendingCents: null,
  });
});

test("a table with an open visit is occupied", () => {
  const floor = buildFallbackFloor({
    tables,
    participantsByVisit: new Map(),
    submittedOrders: [],
  });

  assert.equal(floor.items[1].status, "occupied");
  assert.equal(floor.items[1].visitId, "v2");
});

test("pending participants and client orders waiting for the waiter raise attention", () => {
  const floor = buildFallbackFloor({
    tables,
    participantsByVisit: new Map([
      ["v2", [participant("a", "pending"), participant("b", "approved")]],
    ]),
    submittedOrders: [
      { id: "o1", visitId: "v2", status: "submitted" },
      { id: "o2", visitId: "v2", status: "submitted", createdByStaff: true },
      { id: "o3", visitId: "other", status: "submitted" },
    ],
  });
  const [, occupied] = floor.items;

  assert.deepEqual(occupied.attention, {
    pendingParticipants: 1,
    pendingOrders: 1,
    billRequested: false,
  });
  assert.equal(occupied.needsAttention, true);
});

test("the fallback detail of a free table has no visit", () => {
  const detail = buildFallbackTableDetail({
    table: tables[0],
    participants: [],
    orders: [],
    accounts: [],
    productNames: new Map(),
  });

  assert.deepEqual(detail, {
    tableId: "t1",
    tableCode: "M1",
    status: "free",
    visit: null,
  });
});

test("the fallback detail names orders and accounts after their participant", () => {
  const detail = buildFallbackTableDetail({
    table: tables[1],
    participants: [participant("a", "approved", { alias: "Ana" })],
    orders: [
      {
        id: "o1",
        accountId: "acc-a",
        status: "submitted",
        submittedAt: "2026-12-11T18:05:00Z",
        notes: null,
        totalCents: 900,
        currency: "USD",
        items: [
          {
            id: "i1",
            productId: "p1",
            quantity: 1,
            unitPriceCents: 900,
            subtotalCents: 900,
            notes: null,
          },
        ],
      },
    ],
    accounts: [
      {
        id: "acc-a",
        participantId: "a",
        totalCents: 900,
        paidCents: 0,
        pendingCents: 900,
        status: "open",
      },
    ],
    productNames: new Map([["p1", "Ceviche mixto"]]),
  });

  assert.equal(detail.status, "occupied");
  assert.equal(detail.visit.id, "v2");
  assert.equal(detail.visit.orders[0].alias, "Ana");
  assert.equal(detail.visit.orders[0].participantId, "a");
  assert.equal(detail.visit.orders[0].items[0].productName, "Ceviche mixto");
  assert.deepEqual(detail.visit.accounts[0], {
    id: "acc-a",
    participantId: "a",
    alias: "Ana",
    totalCents: 900,
    paidCents: 0,
    pendingCents: 900,
    billRequestedAt: null,
    status: "open",
  });
});
