import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapWaiterOrder } from './waiterOrderMapper.js';

const PRODUCT_ID = '2e446a7a-98cd-4528-9e25-ad514ae0e817';
const VISIT_ID = '1be9dd41-f3e7-44e2-bafa-257fcde23669';

function buildOrder(overrides = {}) {
  return {
    id: 'd273b404-ac85-47a1-a916-5addeac94335',
    status: 'submitted',
    visitId: VISIT_ID,
    currency: 'USD',
    totalCents: 1300,
    items: [{ productId: PRODUCT_ID, quantity: 2, unitPriceCents: 650, subtotalCents: 1300 }],
    history: [],
    ...overrides,
  };
}

test('labels API history events, which arrive with the order. prefix', () => {
  const order = buildOrder({
    history: [
      { event: 'order.submitted', occurredAt: '2026-12-06T13:22:00Z' },
      { event: 'order.start-preparation', occurredAt: '2026-12-06T13:25:00Z' },
      { event: 'order.ready', occurredAt: '2026-12-06T13:35:00Z' },
      { event: 'order.deliver', occurredAt: '2026-12-06T13:40:00Z' },
    ],
  });

  const labels = mapWaiterOrder(order, new Map(), new Map()).history.map((event) => event.label);

  assert.deepEqual(labels, ['Pedido recibido', 'Preparación iniciada', 'Pedido marcado como listo', 'Pedido entregado']);
});

test('never shows a raw event code for an unknown history event', () => {
  const order = buildOrder({ history: [{ event: 'order.something-new', occurredAt: '2026-12-06T13:22:00Z' }] });

  const [event] = mapWaiterOrder(order, new Map(), new Map()).history;

  assert.equal(event.label, 'Actualización del pedido');
});

test('uses the table code when the visit belongs to a known table', () => {
  const mapped = mapWaiterOrder(buildOrder(), new Map(), new Map([[VISIT_ID, 'M1']]));

  assert.equal(mapped.tableLabel, 'M1');
  assert.equal(mapped.tableUnavailable, false);
});

test('falls back to a readable table label without exposing the visit id', () => {
  const mapped = mapWaiterOrder(buildOrder(), new Map(), new Map());

  assert.equal(mapped.tableLabel, 'Mesa sin código');
  assert.equal(mapped.tableUnavailable, true);
  assert.ok(!mapped.tableLabel.includes(VISIT_ID.slice(0, 8)));
});

test('falls back to a readable product name without exposing the product id', () => {
  const [item] = mapWaiterOrder(buildOrder(), new Map(), new Map()).items;

  assert.equal(item.name, 'Producto sin nombre');
});

test('uses the catalog name when the product is known', () => {
  const [item] = mapWaiterOrder(buildOrder(), new Map([[PRODUCT_ID, 'Ceviche de pescado']]), new Map()).items;

  assert.equal(item.name, 'Ceviche de pescado');
});
