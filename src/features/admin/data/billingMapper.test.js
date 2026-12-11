import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BILLING_TABS,
  accountAmountRows,
  accountPrimaryAction,
  accountStatus,
  cashChange,
  describePlace,
  orderLineRows,
  paymentRow,
  resolutionStatus,
} from "./billingMapper.js";

const openLocal = {
  id: "a1",
  modality: "local",
  status: "open",
  visitId: "v1",
  participantId: "p1",
  currency: "USD",
  totalCents: 3000,
  paidCents: 0,
  pendingCents: 3000,
  refundPendingCents: 0,
  refundedCents: 0,
  pendingSettlement: null,
};
const all = ["settlements.manage", "payments.collect", "payments.verify"];

test("tabs use plain Spanish", () => {
  assert.deepEqual(
    BILLING_TABS.map(({ value, label }) => [value, label]),
    [
      ["due", "Por cobrar"],
      ["paid", "Cobrados"],
      ["cancellations", "Cancelaciones"],
      ["refunds", "Reembolsos"],
    ],
  );
});

test("order lines show quantity times unit price and the subtotal", () => {
  assert.deepEqual(
    orderLineRows([
      {
        id: "l1",
        productName: "Ceviche mixto",
        quantity: 2,
        unitPriceCents: 950,
        subtotalCents: 1900,
      },
    ]),
    [
      {
        key: "l1",
        name: "Ceviche mixto",
        detail: "2 × $9,50",
        subtotal: "$19,00",
        note: "",
      },
    ],
  );
});

test("order lines derive the unit price and accept a name resolver and notes", () => {
  const [row] = orderLineRows(
    [{ productId: "x", quantity: 3, subtotalCents: 300, notes: " sin hielo " }],
    "USD",
    () => "Agua",
  );
  assert.equal(row.name, "Agua");
  assert.equal(row.detail, "3 × $1,00");
  assert.equal(row.note, "sin hielo");
  assert.equal(row.key, "x-0");
  assert.equal(
    orderLineRows([{ quantity: 1, subtotalCents: 100 }])[0].name,
    "Producto",
  );
  assert.deepEqual(orderLineRows(undefined), []);
});

test("totals highlight the pending amount and hide zero refunds", () => {
  assert.deepEqual(accountAmountRows(openLocal), [
    { label: "Total", value: "$30,00", highlight: false },
    { label: "Pagado", value: "$0,00", highlight: false },
    { label: "Pendiente", value: "$30,00", highlight: true },
  ]);
  const rows = accountAmountRows({
    ...openLocal,
    refundPendingCents: 500,
    refundedCents: 200,
  });
  assert.deepEqual(
    rows.slice(3).map(({ label }) => label),
    ["Reembolso pendiente", "Reembolsado"],
  );
});

test("names the place by table and client alias", () => {
  const lookup = {
    tableCodeByVisit: new Map([["v1", "M3"]]),
    aliasByParticipant: new Map([["p1", "Ana"]]),
  };
  assert.deepEqual(describePlace(openLocal, lookup), {
    title: "Mesa M3",
    subtitle: "Ana",
  });
  assert.deepEqual(describePlace(openLocal, {}), {
    title: "Salón",
    subtitle: "",
  });
  assert.deepEqual(describePlace({ modality: "delivery" }, lookup), {
    title: "Domicilio",
    subtitle: "",
  });
});

test("account status in plain words", () => {
  assert.deepEqual(accountStatus(openLocal), {
    label: "Por cobrar",
    tone: "warning",
  });
  assert.deepEqual(
    accountStatus({
      ...openLocal,
      pendingSettlement: { id: "s1", totalCents: 3000 },
    }),
    { label: "Cobro en curso", tone: "info" },
  );
  assert.deepEqual(
    accountStatus({ ...openLocal, totalCents: 0, pendingCents: 0 }),
    { label: "Sin consumo", tone: "neutral" },
  );
  assert.deepEqual(
    accountStatus({
      ...openLocal,
      status: "closed",
      pendingCents: 0,
      paidCents: 3000,
    }),
    { label: "Cobrada", tone: "success" },
  );
  assert.deepEqual(
    accountStatus({ ...openLocal, status: "closed", refundPendingCents: 100 }),
    { label: "Reembolso pendiente", tone: "danger" },
  );
});

test("the one action of an open table account is collecting its pending amount", () => {
  assert.deepEqual(accountPrimaryAction(openLocal, [], all), {
    kind: "collect",
    label: "Cobrar $30,00",
  });
});

test("a transfer waiting for verification comes before cash", () => {
  const payments = [
    {
      id: "pay1",
      method: "transfer",
      status: "pendingVerification",
      amountCents: 3000,
    },
  ];
  assert.deepEqual(accountPrimaryAction(openLocal, payments, all), {
    kind: "verify",
    label: "Verificar transferencia de $30,00",
    paymentId: "pay1",
  });
  assert.equal(
    accountPrimaryAction(openLocal, payments, ["payments.collect"]),
    null,
  );
});

test("an open account with nothing to pay can be closed", () => {
  assert.deepEqual(
    accountPrimaryAction(
      { ...openLocal, totalCents: 0, pendingCents: 0 },
      [],
      all,
    ),
    { kind: "closeZero", label: "Cerrar cuenta sin cobro" },
  );
});

test("collecting needs permission to collect and to start the charge when none exists", () => {
  assert.equal(accountPrimaryAction(openLocal, [], ["payments.collect"]), null);
  const started = {
    ...openLocal,
    pendingSettlement: { id: "s1", totalCents: 3000 },
  };
  assert.deepEqual(accountPrimaryAction(started, [], ["payments.collect"]), {
    kind: "collect",
    label: "Cobrar $30,00",
  });
});

test("closed accounts with payments offer to see them; delivery has no cash action", () => {
  const closed = {
    ...openLocal,
    status: "closed",
    pendingCents: 0,
    paidCents: 3000,
  };
  assert.deepEqual(accountPrimaryAction(closed, [{ id: "x" }], all), {
    kind: "payments",
    label: "Ver pagos",
  });
  assert.equal(
    accountPrimaryAction({ ...closed, paidCents: 0 }, [], all),
    null,
  );
  assert.equal(
    accountPrimaryAction({ ...openLocal, modality: "delivery" }, [], all),
    null,
  );
});

test("cash change needs enough money", () => {
  assert.deepEqual(cashChange("50", 3000), {
    receivedCents: 5000,
    changeCents: 2000,
    error: "",
  });
  assert.deepEqual(cashChange("30,00", 3000), {
    receivedCents: 3000,
    changeCents: 0,
    error: "",
  });
  assert.equal(cashChange("20", 3000).error, "Recibiste menos que el total.");
  assert.equal(cashChange("abc", 3000).error, "Ingresa el efectivo recibido.");
  assert.equal(cashChange("", 3000).changeCents, null);
});

test("payment rows describe method, amount and status", () => {
  assert.deepEqual(
    paymentRow({
      id: "p",
      method: "cash",
      status: "confirmed",
      amountCents: 3000,
      changeCents: 2000,
      createdAt: "2026-12-10T20:00:00Z",
    }),
    {
      key: "p",
      title: "Efectivo",
      amount: "$30,00",
      status: "Confirmado",
      detail: "Vuelto $20,00",
      createdAt: "2026-12-10T20:00:00Z",
    },
  );
  assert.equal(
    paymentRow({
      id: "q",
      method: "transfer",
      status: "pendingVerification",
      amountCents: 1,
    }).status,
    "Por verificar",
  );
  assert.equal(
    paymentRow({
      id: "r",
      method: "transfer",
      status: "rejected",
      amountCents: 1,
      rejectionReason: "No llegó",
    }).detail,
    "No llegó",
  );
});

test("cancellations and refunds use plain status words", () => {
  assert.deepEqual(resolutionStatus("cancellations", "pending"), {
    label: "Por decidir",
    tone: "warning",
  });
  assert.deepEqual(resolutionStatus("cancellations", "approved"), {
    label: "Aprobada",
    tone: "success",
  });
  assert.deepEqual(resolutionStatus("cancellations", "rejected"), {
    label: "Rechazada",
    tone: "danger",
  });
  assert.deepEqual(resolutionStatus("refunds", "pending"), {
    label: "Por devolver",
    tone: "warning",
  });
  assert.deepEqual(resolutionStatus("refunds", "completed"), {
    label: "Devuelto",
    tone: "success",
  });
  assert.deepEqual(resolutionStatus("refunds", "raro"), {
    label: "raro",
    tone: "neutral",
  });
});
