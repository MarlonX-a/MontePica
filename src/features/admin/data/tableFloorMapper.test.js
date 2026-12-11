import assert from "node:assert/strict";
import { test } from "node:test";
import {
  attentionText,
  filterByLiveStatus,
  mergeFloorIntoTables,
  summarizeFloor,
  TABLE_LIVE_FILTERS,
} from "./tableFloorMapper.js";

const tables = [
  { id: "t1", code: "M1", active: true, openVisitId: null },
  { id: "t2", code: "M2", active: true, openVisitId: "v2" },
  { id: "t3", code: "M3", active: true, openVisitId: "v3" },
  { id: "t4", code: "M4", active: false, openVisitId: null },
];

const floor = [
  {
    tableId: "t1",
    status: "free",
    needsAttention: false,
    attention: {
      pendingParticipants: 0,
      pendingOrders: 0,
      billRequested: false,
    },
  },
  {
    tableId: "t2",
    status: "occupied",
    needsAttention: false,
    attention: {
      pendingParticipants: 0,
      pendingOrders: 0,
      billRequested: false,
    },
    visitId: "v2",
    openedAt: "2026-12-10T18:00:00Z",
    totalCents: 2400,
    pendingCents: 2400,
  },
  {
    tableId: "t3",
    status: "occupied",
    needsAttention: true,
    attention: {
      pendingParticipants: 2,
      pendingOrders: 1,
      billRequested: true,
    },
    visitId: "v3",
    totalCents: 900,
    pendingCents: 0,
  },
];

test("derives libre, ocupada, atención and inactiva from the live floor", () => {
  const byCode = Object.fromEntries(
    mergeFloorIntoTables(tables, floor).map((table) => [table.code, table]),
  );
  assert.deepEqual(
    ["M1", "M2", "M3", "M4"].map((code) => [
      byCode[code].live,
      byCode[code].liveLabel,
    ]),
    [
      ["free", "Libre"],
      ["occupied", "Ocupada"],
      ["attention", "Requiere atención"],
      ["inactive", "Inactiva"],
    ],
  );
  assert.equal(byCode.M2.totalCents, 2400);
  assert.equal(
    byCode.M3.attentionText,
    "2 solicitudes de ingreso · 1 pedido por confirmar · Cuenta solicitada",
  );
});

test("a free table with a pending join request also needs attention", () => {
  const [table] = mergeFloorIntoTables(
    [tables[0]],
    [
      {
        ...floor[0],
        needsAttention: true,
        attention: {
          pendingParticipants: 1,
          pendingOrders: 0,
          billRequested: false,
        },
      },
    ],
  );
  assert.equal(table.live, "attention");
  assert.equal(table.attentionText, "1 solicitud de ingreso");
});

test("without the live floor an open visit counts as occupied", () => {
  const merged = mergeFloorIntoTables(tables, null);
  assert.deepEqual(
    merged.map(({ live }) => live),
    ["free", "occupied", "occupied", "inactive"],
  );
  assert.equal(merged[1].totalCents, null);
});

test("a table missing from the floor falls back to its visit", () => {
  const [, second] = mergeFloorIntoTables(tables.slice(0, 2), [floor[0]]);
  assert.equal(second.live, "occupied");
});

test("attention text is empty when nothing is pending", () => {
  assert.equal(
    attentionText({
      pendingParticipants: 0,
      pendingOrders: 0,
      billRequested: false,
    }),
    "",
  );
  assert.equal(attentionText(undefined), "");
  assert.equal(attentionText({ pendingOrders: 3 }), "3 pedidos por confirmar");
});

test("summarizes free, occupied and attention tables for the home screen", () => {
  assert.deepEqual(summarizeFloor(mergeFloorIntoTables(tables, floor)), {
    free: 1,
    occupied: 2,
    attention: 1,
    inactive: 1,
  });
});

test("filters by live status, with attention tables counted as occupied too", () => {
  const merged = mergeFloorIntoTables(tables, floor);
  const codes = (filter) =>
    filterByLiveStatus(merged, filter).map(({ code }) => code);
  assert.deepEqual(
    TABLE_LIVE_FILTERS.map(({ value }) => value),
    ["all", "attention", "occupied", "free", "inactive"],
  );
  assert.deepEqual(codes("all"), ["M3", "M1", "M2", "M4"]);
  assert.deepEqual(codes("attention"), ["M3"]);
  assert.deepEqual(codes("occupied"), ["M3", "M2"]);
  assert.deepEqual(codes("free"), ["M1"]);
  assert.deepEqual(codes("inactive"), ["M4"]);
});

test("lists tables needing attention first, then by code in natural order", () => {
  const merged = mergeFloorIntoTables(
    [
      { id: "a", code: "M10", active: true, openVisitId: null },
      { id: "b", code: "M2", active: true, openVisitId: null },
      { id: "c", code: "M3", active: true, openVisitId: "v" },
    ],
    [
      {
        tableId: "c",
        status: "occupied",
        needsAttention: true,
        attention: { billRequested: true },
      },
    ],
  );
  assert.deepEqual(
    merged.map(({ code }) => code),
    ["M3", "M2", "M10"],
  );
});
