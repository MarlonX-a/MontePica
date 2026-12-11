import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attentionReasons,
  countTablesNeedingAttention,
  mapFloorTables,
} from "./floorBoard.js";

function table(overrides = {}) {
  return {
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
    totalCents: 0,
    pendingCents: 0,
    ...overrides,
  };
}

const quiet = {
  pendingParticipants: 0,
  pendingOrders: 0,
  billRequested: false,
};

test("a table without attention has no reason chips", () => {
  assert.deepEqual(attentionReasons(quiet), []);
});

test("pending participants read as a count to approve", () => {
  assert.deepEqual(attentionReasons({ ...quiet, pendingParticipants: 1 }), [
    "1 por aprobar",
  ]);
  assert.deepEqual(attentionReasons({ ...quiet, pendingParticipants: 2 }), [
    "2 por aprobar",
  ]);
});

test('one new order reads "Pedido nuevo" and several read with their count', () => {
  assert.deepEqual(attentionReasons({ ...quiet, pendingOrders: 1 }), [
    "Pedido nuevo",
  ]);
  assert.deepEqual(attentionReasons({ ...quiet, pendingOrders: 3 }), [
    "3 pedidos nuevos",
  ]);
});

test('a requested bill reads "Pidió la cuenta" after the other reasons', () => {
  const reasons = attentionReasons({
    pendingParticipants: 2,
    pendingOrders: 1,
    billRequested: true,
  });

  assert.deepEqual(reasons, [
    "2 por aprobar",
    "Pedido nuevo",
    "Pidió la cuenta",
  ]);
});

test("missing attention data is treated as nothing pending", () => {
  assert.deepEqual(attentionReasons(undefined), []);
});

test("maps a free table to the free state without a total", () => {
  const [mapped] = mapFloorTables([table()]);

  assert.equal(mapped.state, "free");
  assert.equal(mapped.stateLabel, "Libre");
  assert.equal(mapped.totalLabel, null);
  assert.deepEqual(mapped.reasons, []);
});

test("maps an occupied table with its formatted total", () => {
  const [mapped] = mapFloorTables([
    table({ status: "occupied", visitId: "v1", totalCents: 1850 }),
  ]);

  assert.equal(mapped.state, "occupied");
  assert.equal(mapped.stateLabel, "Ocupada");
  assert.match(mapped.totalLabel, /18,50/);
});

test("an occupied table without a known total shows no total", () => {
  const [mapped] = mapFloorTables([
    table({ status: "occupied", visitId: "v1", totalCents: null }),
  ]);

  assert.equal(mapped.totalLabel, null);
});

test("an occupied table flagged by the API needs attention", () => {
  const [mapped] = mapFloorTables([
    table({
      status: "occupied",
      needsAttention: true,
      attention: { ...quiet, billRequested: true },
    }),
  ]);

  assert.equal(mapped.state, "attention");
  assert.equal(mapped.stateLabel, "Requiere atención");
  assert.deepEqual(mapped.reasons, ["Pidió la cuenta"]);
});

test("pending requests mark a table for attention even if the flag is missing", () => {
  const [mapped] = mapFloorTables([
    table({ attention: { ...quiet, pendingParticipants: 1 } }),
  ]);

  assert.equal(mapped.state, "attention");
});

test("sorts tables needing attention first, then occupied, then free", () => {
  const sorted = mapFloorTables([
    table({ tableId: "a", tableCode: "M1" }),
    table({ tableId: "b", tableCode: "M2", status: "occupied" }),
    table({
      tableId: "c",
      tableCode: "M3",
      status: "occupied",
      needsAttention: true,
      attention: { ...quiet, pendingOrders: 1 },
    }),
  ]);

  assert.deepEqual(
    sorted.map((item) => item.id),
    ["c", "b", "a"],
  );
});

test("within the same state, tables follow their code in natural order", () => {
  const sorted = mapFloorTables([
    table({ tableId: "ten", tableCode: "M10" }),
    table({ tableId: "two", tableCode: "M2" }),
    table({ tableId: "one", tableCode: "M1" }),
  ]);

  assert.deepEqual(
    sorted.map((item) => item.code),
    ["M1", "M2", "M10"],
  );
});

test("does not mutate the list it receives", () => {
  const items = [
    table({ tableId: "b", tableCode: "M2" }),
    table({ tableId: "a", tableCode: "M1" }),
  ];

  mapFloorTables(items);

  assert.equal(items[0].tableId, "b");
});

test("counts only the tables that need attention for the tab badge", () => {
  const tables = mapFloorTables([
    table({ tableId: "a" }),
    table({
      tableId: "b",
      status: "occupied",
      needsAttention: true,
      attention: { ...quiet, pendingOrders: 2 },
    }),
    table({ tableId: "c", attention: { ...quiet, pendingParticipants: 1 } }),
  ]);

  assert.equal(countTablesNeedingAttention(tables), 2);
});
