import { test } from "node:test";
import assert from "node:assert/strict";
import { mapTableDetail } from "./tableDetail.js";

function order(id, status, overrides = {}) {
  return {
    id,
    status,
    submittedAt: "2026-12-11T18:00:00Z",
    notes: null,
    totalCents: 650,
    currency: "USD",
    items: [
      {
        id: `${id}-i`,
        productId: "p1",
        productName: "Ceviche de pescado",
        quantity: 1,
        unitPriceCents: 650,
        subtotalCents: 650,
        notes: null,
      },
    ],
    ...overrides,
  };
}

function account(id, overrides = {}) {
  return {
    id,
    participantId: `part-${id}`,
    alias: `Cliente ${id}`,
    totalCents: 1000,
    paidCents: 0,
    pendingCents: 1000,
    billRequestedAt: null,
    status: "open",
    ...overrides,
  };
}

function detail(visit) {
  return {
    tableId: "t1",
    tableCode: "M4",
    status: visit ? "occupied" : "free",
    visit,
  };
}

function visit(overrides = {}) {
  return {
    id: "v1",
    openedAt: "2026-12-11T17:30:00Z",
    participants: [],
    orders: [],
    accounts: [],
    ...overrides,
  };
}

test("a free table has no visit and nothing to show", () => {
  const mapped = mapTableDetail(detail(null));

  assert.equal(mapped.isFree, true);
  assert.equal(mapped.tableCode, "M4");
  assert.deepEqual(mapped.requests, []);
  assert.equal(mapped.canClose, false);
});

test("only pending participants appear as entry requests, oldest first", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        participants: [
          {
            id: "a",
            alias: "Ana",
            status: "approved",
            accessMethod: "qr",
            requestedAt: "2026-12-11T17:00:00Z",
          },
          {
            id: "b",
            alias: "Beto",
            status: "pending",
            accessMethod: "manual",
            requestedAt: "2026-12-11T17:40:00Z",
          },
          {
            id: "c",
            alias: "Caro",
            status: "pending",
            accessMethod: "qr",
            requestedAt: "2026-12-11T17:35:00Z",
          },
        ],
      }),
    ),
  );

  assert.deepEqual(
    mapped.requests.map((request) => request.id),
    ["c", "b"],
  );
  assert.equal(mapped.requests[1].isManual, true);
  assert.equal(mapped.requests[0].isManual, false);
});

test("a request without alias still has a readable name", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        participants: [
          {
            id: "x",
            alias: "  ",
            status: "pending",
            accessMethod: "qr",
            requestedAt: null,
          },
        ],
      }),
    ),
  );

  assert.equal(mapped.requests[0].alias, "Cliente sin nombre");
});

test("received orders are new; preparing and ready orders are in progress", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        orders: [
          order("o1", "submitted"),
          order("o2", "preparing"),
          order("o3", "ready"),
          order("o4", "delivered"),
          order("o5", "cancelled"),
        ],
      }),
    ),
  );

  assert.deepEqual(
    mapped.newOrders.map((item) => item.id),
    ["o1"],
  );
  assert.deepEqual(
    mapped.activeOrders.map((item) => item.id),
    ["o2", "o3"],
  );
  assert.equal(mapped.newOrders[0].next.action, "start-preparation");
  assert.equal(mapped.activeOrders[1].next.action, "deliver");
});

test("order lines keep product name, quantity, kitchen notes and money labels", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        orders: [
          order("o1", "submitted", {
            notes: "Para compartir",
            items: [
              {
                id: "i1",
                productId: "p1",
                productName: "Ceviche mixto",
                quantity: 2,
                unitPriceCents: 900,
                subtotalCents: 1800,
                notes: "Sin cebolla",
              },
            ],
          }),
        ],
      }),
    ),
  );
  const [line] = mapped.newOrders[0].items;

  assert.equal(line.name, "Ceviche mixto");
  assert.equal(line.quantity, 2);
  assert.equal(line.notes, "Sin cebolla");
  assert.match(line.subtotalLabel, /18,00/);
  assert.equal(mapped.newOrders[0].notes, "Para compartir");
});

test("accounts that asked for the bill come first and show what is pending", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        accounts: [
          account("a1", { alias: "Ana" }),
          account("a2", {
            alias: "Beto",
            billRequestedAt: "2026-12-11T18:30:00Z",
            paidCents: 400,
            pendingCents: 600,
          }),
        ],
      }),
    ),
  );

  assert.deepEqual(
    mapped.accounts.map((item) => item.alias),
    ["Beto", "Ana"],
  );
  assert.equal(mapped.accounts[0].billRequested, true);
  assert.match(mapped.accounts[0].pendingLabel, /6,00/);
  assert.match(mapped.accounts[0].paidLabel, /4,00/);
  assert.equal(mapped.accounts[0].isPaid, false);
});

test("pending transfers attach to their account alias and ignore other tables", () => {
  const mapped = mapTableDetail(
    detail(visit({ accounts: [account("a1", { alias: "Ana" })] })),
    {
      transfers: [
        {
          id: "pay1",
          accountId: "a1",
          amountCents: 1000,
          currency: "USD",
          status: "pendingVerification",
          method: "transfer",
        },
        {
          id: "pay2",
          accountId: "other",
          amountCents: 500,
          currency: "USD",
          status: "pendingVerification",
          method: "transfer",
        },
      ],
    },
  );

  assert.deepEqual(
    mapped.transfers.map((item) => item.id),
    ["pay1"],
  );
  assert.equal(mapped.transfers[0].alias, "Ana");
  assert.match(mapped.transfers[0].amountLabel, /10,00/);
});

test("a table can be closed once everything is paid and served", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        orders: [order("o1", "delivered")],
        accounts: [account("a1", { paidCents: 1000, pendingCents: 0 })],
      }),
    ),
  );

  assert.equal(mapped.canClose, true);
});

test("a table with a pending balance cannot be closed", () => {
  const mapped = mapTableDetail(detail(visit({ accounts: [account("a1")] })));

  assert.equal(mapped.canClose, false);
});

test("a table with an order in progress cannot be closed", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        orders: [order("o1", "ready")],
        accounts: [account("a1", { paidCents: 1000, pendingCents: 0 })],
      }),
    ),
  );

  assert.equal(mapped.canClose, false);
});

test("a table with an entry request or a transfer to verify cannot be closed", () => {
  const paid = account("a1", { paidCents: 1000, pendingCents: 0 });
  const withRequest = mapTableDetail(
    detail(
      visit({
        accounts: [paid],
        participants: [
          {
            id: "p",
            alias: "Ana",
            status: "pending",
            accessMethod: "qr",
            requestedAt: null,
          },
        ],
      }),
    ),
  );
  const withTransfer = mapTableDetail(detail(visit({ accounts: [paid] })), {
    transfers: [
      { id: "pay", accountId: "a1", amountCents: 100, currency: "USD" },
    ],
  });

  assert.equal(withRequest.canClose, false);
  assert.equal(withTransfer.canClose, false);
});

test("each order shows who ordered it and whether the waiter added it", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        orders: [
          order("o1", "submitted", { participantId: "part-a1", alias: "Ana" }),
          order("o2", "submitted", {
            participantId: "part-a2",
            alias: null,
            createdByStaff: true,
          }),
        ],
        participants: [
          {
            id: "part-a2",
            alias: "Beto",
            status: "approved",
            accessMethod: "qr",
            requestedAt: null,
          },
        ],
      }),
    ),
  );

  assert.equal(mapped.newOrders[0].orderedBy, "Ana");
  assert.equal(mapped.newOrders[0].createdByStaff, false);
  assert.equal(mapped.activeOrders[0].orderedBy, "Beto");
  assert.equal(mapped.activeOrders[0].createdByStaff, true);
});

test("an order the waiter added is already confirmed and goes straight to in progress", () => {
  const mapped = mapTableDetail(
    detail(
      visit({ orders: [order("o1", "submitted", { createdByStaff: true })] }),
    ),
  );

  assert.deepEqual(mapped.newOrders, []);
  assert.deepEqual(
    mapped.activeOrders.map((item) => item.id),
    ["o1"],
  );
  assert.equal(mapped.activeOrders[0].next.label, "Iniciar preparación");
  assert.equal(mapped.activeOrders[0].canEdit, true);
});

test("only received orders can be edited or cancelled directly", () => {
  const mapped = mapTableDetail(
    detail(
      visit({ orders: [order("o1", "submitted"), order("o2", "preparing")] }),
    ),
  );

  assert.equal(mapped.newOrders[0].canEdit, true);
  assert.equal(mapped.activeOrders[0].canEdit, false);
});

test("approved participants are the ones the waiter can add an order for", () => {
  const mapped = mapTableDetail(
    detail(
      visit({
        participants: [
          {
            id: "a",
            alias: "Ana",
            status: "approved",
            accessMethod: "qr",
            requestedAt: null,
          },
          {
            id: "b",
            alias: "Beto",
            status: "pending",
            accessMethod: "qr",
            requestedAt: null,
          },
          {
            id: "c",
            alias: "Caro",
            status: "finished",
            accessMethod: "qr",
            requestedAt: null,
          },
        ],
      }),
    ),
  );

  assert.deepEqual(mapped.approvedParticipants, [{ id: "a", alias: "Ana" }]);
});

test("a pending cancellation request attaches to its order in progress", () => {
  const mapped = mapTableDetail(
    detail(visit({ orders: [order("o1", "preparing"), order("o2", "ready")] })),
    {
      cancellations: [
        {
          id: "c1",
          orderId: "o1",
          status: "pending",
          reason: "Se demora mucho",
        },
        {
          id: "c2",
          orderId: "elsewhere",
          status: "pending",
          reason: "Otra mesa",
        },
        { id: "c3", orderId: "o2", status: "rejected", reason: "Ya resuelta" },
      ],
    },
  );

  assert.deepEqual(mapped.activeOrders[0].cancellation, {
    id: "c1",
    reason: "Se demora mucho",
  });
  assert.equal(mapped.activeOrders[1].cancellation, null);
});
