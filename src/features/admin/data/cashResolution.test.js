import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accountSummary,
  deliveryPath,
  openOrderIds,
  resolutionTotals,
} from "./cashResolution.js";

test("a table order walks every remaining step until delivered", () => {
  assert.deepEqual(deliveryPath({ status: "submitted", modality: "local" }), [
    "start-preparation",
    "ready",
    "deliver",
  ]);
  assert.deepEqual(deliveryPath({ status: "preparing", modality: "local" }), [
    "ready",
    "deliver",
  ]);
  assert.deepEqual(deliveryPath({ status: "ready", modality: "local" }), [
    "deliver",
  ]);
});

test("a delivery order is dispatched before it is delivered", () => {
  assert.deepEqual(deliveryPath({ status: "ready", modality: "delivery" }), [
    "dispatch",
    "deliver",
  ]);
  assert.deepEqual(
    deliveryPath({ status: "dispatched", modality: "delivery" }),
    ["deliver"],
  );
});

test("finished orders need nothing", () => {
  assert.deepEqual(
    deliveryPath({ status: "delivered", modality: "local" }),
    [],
  );
  assert.deepEqual(
    deliveryPath({ status: "cancelled", modality: "local" }),
    [],
  );
});

test("open orders of an account, once each, ignoring finished ones", () => {
  const account = {
    items: [
      { orderId: "o1", orderStatus: "ready" },
      { orderId: "o1", orderStatus: "ready" },
      { orderId: "o2", orderStatus: "delivered" },
      { orderId: "o3", orderStatus: "submitted" },
      { orderId: "o4", orderStatus: "cancelled" },
    ],
  };
  assert.deepEqual(openOrderIds(account), ["o1", "o3"]);
});

test("summarizes what an account still needs in plain words", () => {
  const account = {
    items: [
      { orderId: "o1", orderStatus: "ready" },
      { orderId: "o3", orderStatus: "submitted" },
    ],
    pendingCents: 1350,
  };
  assert.deepEqual(accountSummary(account), {
    openOrders: 2,
    pendingCents: 1350,
    text: "2 pedidos por entregar · $13,50 por cobrar",
  });
  assert.equal(
    accountSummary({ items: [], pendingCents: 1100 }).text,
    "$11,00 por cobrar",
  );
  assert.equal(
    accountSummary({
      items: [{ orderId: "o1", orderStatus: "preparing" }],
      pendingCents: 0,
    }).text,
    "1 pedido por entregar",
  );
});

test("adds up what resolving everything will do", () => {
  assert.deepEqual(
    resolutionTotals([
      { items: [{ orderId: "a", orderStatus: "ready" }], pendingCents: 1100 },
      { items: [], pendingCents: 250 },
    ]),
    { openOrders: 1, pendingCents: 1350, accounts: 2 },
  );
});
