import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAttentionItems } from "./attentionItems.js";

test("lists only non-zero items, most urgent first, each with its destination", () => {
  const items = buildAttentionItems({
    pendingOrders: 1,
    attentionTables: 2,
    pendingDeliveries: 3,
    pendingTransfers: 1,
    pendingCancellations: 0,
    dueAccounts: 2,
  });
  assert.deepEqual(items, [
    {
      key: "pendingOrders",
      label: "1 pedido por confirmar",
      href: { pathname: "/admin/orders", params: { status: "submitted" } },
    },
    {
      key: "attentionTables",
      label: "2 mesas requieren atención",
      href: { pathname: "/admin/tables", params: { filter: "attention" } },
    },
    {
      key: "pendingDeliveries",
      label: "3 domicilios por aprobar",
      href: { pathname: "/admin/orders", params: { modality: "delivery" } },
    },
    {
      key: "pendingTransfers",
      label: "1 transferencia por verificar",
      href: { pathname: "/admin/deliveries", params: { section: "transfers" } },
    },
    {
      key: "dueAccounts",
      label: "2 cuentas por cobrar",
      href: { pathname: "/admin/billing", params: { tab: "due" } },
    },
  ]);
});

test("singular and plural labels", () => {
  const labels = (counts) =>
    buildAttentionItems(counts).map(({ label }) => label);
  assert.deepEqual(labels({ attentionTables: 1, pendingCancellations: 2 }), [
    "1 mesa requiere atención",
    "2 cancelaciones por decidir",
  ]);
  assert.deepEqual(
    labels({ pendingCancellations: 1, dueAccounts: 1, pendingDeliveries: 1 }),
    [
      "1 domicilio por aprobar",
      "1 cancelación por decidir",
      "1 cuenta por cobrar",
    ],
  );
});

test("nothing to show when every count is zero or unknown", () => {
  assert.deepEqual(
    buildAttentionItems({ pendingOrders: 0, dueAccounts: null }),
    [],
  );
  assert.deepEqual(buildAttentionItems({}), []);
});
