import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeTableAccount } from "./tableAccount.js";

const line = (orderId, orderStatus, productName, quantity, unitPriceCents) => ({
  id: `${orderId}-${productName}`,
  orderId,
  orderStatus,
  productId: productName,
  productName,
  quantity,
  unitPriceCents,
  subtotalCents: quantity * unitPriceCents,
});

const account = (overrides = {}) => ({
  id: "a1",
  currency: "USD",
  items: [
    line("o1", "delivered", "Ceviche de pescado", 2, 650),
    line("o1", "delivered", "Limonada", 1, 200),
    line("o2", "preparing", "Ceviche mixto", 1, 900),
  ],
  totalCents: 2400,
  paidCents: 0,
  pendingCents: 2400,
  pendingSettlement: null,
  billRequestedAt: null,
  ...overrides,
});

test("groups the account lines by order, keeping the order they were placed", () => {
  const summary = summarizeTableAccount(account());

  assert.deepEqual(
    summary.orders.map((order) => order.orderId),
    ["o1", "o2"],
  );
  assert.equal(summary.orders[0].items.length, 2);
  assert.equal(summary.orders[0].totalCents, 1500);
  assert.equal(summary.orders[1].status, "preparing");
});

test("takes total, paid and pending from the account", () => {
  const summary = summarizeTableAccount(
    account({ paidCents: 1000, pendingCents: 1400 }),
  );

  assert.equal(summary.totalCents, 2400);
  assert.equal(summary.paidCents, 1000);
  assert.equal(summary.pendingCents, 1400);
});

test("an account with consumption and no bill request is open", () => {
  assert.equal(summarizeTableAccount(account()).stage, "open");
});

test("after asking for the bill the stage is billRequested", () => {
  const summary = summarizeTableAccount(
    account({ billRequestedAt: "2026-12-11T15:00:00.000Z" }),
  );

  assert.equal(summary.stage, "billRequested");
});

test("a pending settlement means the bill is ready to pay", () => {
  const summary = summarizeTableAccount(
    account({
      billRequestedAt: "2026-12-11T15:00:00.000Z",
      pendingSettlement: { id: "s1", status: "pending", totalCents: 2400 },
    }),
  );

  assert.equal(summary.stage, "settlementReady");
});

test("nothing pending on a consumed account means it is paid", () => {
  const summary = summarizeTableAccount(
    account({ paidCents: 2400, pendingCents: 0 }),
  );

  assert.equal(summary.stage, "paid");
});

test("an account without lines is empty, not paid", () => {
  const summary = summarizeTableAccount(
    account({ items: [], totalCents: 0, pendingCents: 0 }),
  );

  assert.equal(summary.stage, "empty");
  assert.deepEqual(summary.orders, []);
});

test("reports whether any order of the account is still in progress", () => {
  assert.equal(summarizeTableAccount(account()).hasOrdersInProgress, true);
  const done = account({
    items: [line("o1", "delivered", "Limonada", 1, 200)],
  });
  assert.equal(summarizeTableAccount(done).hasOrdersInProgress, false);
});

test("a missing account summarizes to an empty one", () => {
  const summary = summarizeTableAccount(null);

  assert.equal(summary.stage, "empty");
  assert.equal(summary.totalCents, 0);
});
