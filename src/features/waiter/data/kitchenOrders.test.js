import { test } from "node:test";
import assert from "node:assert/strict";
import { groupKitchenOrders } from "./kitchenOrders.js";

function order(id, status, overrides = {}) {
  return {
    id,
    status,
    visitId: "v1",
    submittedAt: "2026-12-11T18:00:00Z",
    notes: null,
    totalCents: 650,
    currency: "USD",
    items: [
      {
        id: `${id}-i`,
        productId: "p1",
        quantity: 2,
        unitPriceCents: 325,
        subtotalCents: 650,
        notes: "Sin ají",
      },
    ],
    ...overrides,
  };
}

const tables = [{ id: "t1", code: "M1", visitId: "v1" }];
const names = new Map([["p1", "Ceviche de pescado"]]);

test("groups orders into to confirm, in the kitchen and ready to serve", () => {
  const groups = groupKitchenOrders(
    [
      order("a", "submitted"),
      order("b", "submitted", { createdByStaff: true }),
      order("c", "preparing"),
      order("d", "ready"),
    ],
    { productNames: names, tables },
  );

  assert.deepEqual(
    groups.toConfirm.map((item) => item.id),
    ["a"],
  );
  assert.deepEqual(
    groups.inKitchen.map((item) => item.id),
    ["b", "c"],
  );
  assert.deepEqual(
    groups.ready.map((item) => item.id),
    ["d"],
  );
});

test("the oldest order goes first in each group", () => {
  const groups = groupKitchenOrders(
    [
      order("late", "preparing", { submittedAt: "2026-12-11T18:30:00Z" }),
      order("early", "preparing", { submittedAt: "2026-12-11T18:05:00Z" }),
    ],
    { productNames: names, tables },
  );

  assert.deepEqual(
    groups.inKitchen.map((item) => item.id),
    ["early", "late"],
  );
});

test("each ticket names its table and its products with kitchen notes", () => {
  const [ticket] = groupKitchenOrders([order("a", "preparing")], {
    productNames: names,
    tables,
  }).inKitchen;

  assert.equal(ticket.tableCode, "M1");
  assert.equal(ticket.tableId, "t1");
  assert.equal(ticket.items[0].name, "Ceviche de pescado");
  assert.equal(ticket.items[0].notes, "Sin ají");
  assert.equal(ticket.next.action, "ready");
});

test("an order whose table is unknown still shows a readable label", () => {
  const [ticket] = groupKitchenOrders(
    [order("a", "ready", { visitId: "gone" })],
    { productNames: new Map(), tables },
  ).ready;

  assert.equal(ticket.tableCode, null);
  assert.equal(ticket.heading, "Mesa sin identificar");
  assert.equal(ticket.items[0].name, "Producto sin nombre");
});

test("the ticket heading joins the table code and the client who ordered", () => {
  const [ticket] = groupKitchenOrders(
    [order("a", "preparing", { accountId: "acc-1" })],
    {
      productNames: names,
      tables,
      aliasByAccount: new Map([["acc-1", "Ana"]]),
    },
  ).inKitchen;

  assert.equal(ticket.heading, "M1 · Ana");
  assert.equal(ticket.orderedBy, "Ana");
});

test("without a known client the heading is only the table", () => {
  const [ticket] = groupKitchenOrders(
    [order("a", "preparing", { accountId: "acc-unknown" })],
    { productNames: names, tables, aliasByAccount: new Map() },
  ).inKitchen;

  assert.equal(ticket.heading, "M1");
});

test("a table resolved from the visit lookup is used when the floor lacks it", () => {
  const [ticket] = groupKitchenOrders(
    [order("a", "ready", { visitId: "v9" })],
    {
      productNames: names,
      tables: [...tables, { id: "t9", code: "M09", visitId: "v9" }],
    },
  ).ready;

  assert.equal(ticket.heading, "M09");
  assert.equal(ticket.tableId, "t9");
});
