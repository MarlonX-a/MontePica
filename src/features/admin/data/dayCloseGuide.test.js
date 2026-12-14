import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cleanupSummary,
  findPendingDay,
  pendingSteps,
} from "./dayCloseGuide.js";

test("nothing pending when every count is zero", () => {
  assert.deepEqual(
    pendingSteps({ openCash: 0, unfinishedOrders: 0, unsettledConsumption: 0 }),
    [],
  );
});

test("turns the blockers of the 11 dec into plain steps, cash last", () => {
  const steps = pendingSteps({
    openCash: 1,
    cashWithoutClosure: 1,
    unfinishedOrders: 2,
    activeOrderReservations: 1,
    unsettledConsumption: 3,
    pendingSettlements: 1,
    pendingTransfers: 0,
    pendingCancellations: 0,
  });
  assert.deepEqual(steps, [
    {
      key: "orders",
      text: "2 pedidos sin entregar ni cancelar",
      target: "orders",
    },
    { key: "accounts", text: "3 cuentas sin cobrar", target: "billing" },
    { key: "cash", text: "La caja sigue abierta", target: "cash" },
  ]);
});

test("uses the singular for one item", () => {
  const steps = pendingSteps({
    unfinishedOrders: 1,
    pendingCancellations: 1,
    pendingTransfers: 1,
    pendingSettlements: 1,
  });
  assert.deepEqual(
    steps.map((step) => step.text),
    [
      "1 pedido sin entregar ni cancelar",
      "1 cancelación por decidir",
      "1 cuenta sin cobrar",
      "1 transferencia por revisar",
    ],
  );
});

test("a closed cash without its count still asks to close the cash", () => {
  assert.deepEqual(pendingSteps({ openCash: 0, cashWithoutClosure: 1 }), [
    { key: "cash", text: "La caja no tiene su cierre", target: "cash" },
  ]);
});

test("describes the automatic cleanup in plain words", () => {
  assert.deepEqual(
    cleanupSummary({
      openVisits: 2,
      approvedParticipants: 3,
      unusedDeliveryRequests: 1,
      pendingRedemptions: 0,
      pendingParticipants: 0,
    }),
    [
      "Se cerrarán 2 mesas abiertas.",
      "3 clientes saldrán de sus mesas.",
      "Se cancelará 1 solicitud de domicilio sin usar.",
    ],
  );
});

test("the pending day is an open day from another date", () => {
  const today = "2026-12-14";
  assert.deepEqual(
    findPendingDay(
      [
        { id: "d14", businessDate: "2026-12-14", status: "open" },
        { id: "d11", businessDate: "2026-12-11T05:00:00.000Z", status: "open" },
      ],
      today,
    ),
    { id: "d11", businessDate: "2026-12-11T05:00:00.000Z", status: "open" },
  );
  assert.equal(
    findPendingDay([{ id: "d14", businessDate: today, status: "open" }], today),
    null,
  );
  assert.equal(findPendingDay([], today), null);
});

test('the cash preview name for unpaid table consumption also counts as accounts', () => {
  assert.deepEqual(pendingSteps({ unsettledLocalConsumption: 2 }), [
    { key: 'accounts', text: '2 cuentas sin cobrar', target: 'billing' },
  ]);
});
