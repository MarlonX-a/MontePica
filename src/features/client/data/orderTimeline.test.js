import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderTimeline,
  filterOrderTimeline,
  withProductNames,
} from './orderTimeline.js';

const order = (id, status, accountId, items = []) => ({
  id,
  status,
  accountId,
  modality: 'local',
  items,
});
const account = (id, paidCents, pendingCents, items = []) => ({
  id,
  paidCents,
  pendingCents,
  items,
});

test('marks an order as paid when its account has nothing pending', () => {
  const [entry] = buildOrderTimeline(
    [order('o1', 'delivered', 'a1')],
    [account('a1', 800, 0)],
    [],
  );

  assert.equal(entry.paymentState, 'paid');
  assert.equal(entry.pendingCents, 0);
});

test('marks an order as unpaid with the amount its account still owes', () => {
  const [entry] = buildOrderTimeline(
    [order('o1', 'preparing', 'a1')],
    [account('a1', 0, 2150)],
    [],
  );

  assert.equal(entry.paymentState, 'unpaid');
  assert.equal(entry.pendingCents, 2150);
});

test('does not ask to pay a cancelled order', () => {
  const [entry] = buildOrderTimeline(
    [order('o1', 'cancelled', 'a1')],
    [account('a1', 0, 500)],
    [],
  );

  assert.equal(entry.paymentState, 'none');
});

test('names each product from the items of the order account', () => {
  const orders = [
    order('o1', 'delivered', 'a1', [
      { id: 'i1', productId: 'p1', quantity: 1 },
    ]),
  ];
  const accounts = [
    account('a1', 650, 0, [
      { orderId: 'o1', productId: 'p1', productName: 'Ceviche de pescado' },
    ]),
  ];

  const [entry] = buildOrderTimeline(orders, accounts, []);

  assert.equal(entry.order.items[0].productName, 'Ceviche de pescado');
});

test('attaches only the payments of the order account', () => {
  const payments = [
    { id: 'pay1', accountId: 'a1' },
    { id: 'pay2', accountId: 'a2' },
  ];

  const [entry] = buildOrderTimeline(
    [order('o1', 'delivered', 'a1')],
    [account('a1', 800, 0)],
    payments,
  );

  assert.deepEqual(
    entry.payments.map((payment) => payment.id),
    ['pay1'],
  );
});

test('filters orders by progress and payment state', () => {
  const timeline = buildOrderTimeline(
    [
      order('preparing', 'preparing', 'open'),
      order('delivered', 'delivered', 'closed'),
      order('cancelled', 'cancelled', 'open'),
    ],
    [account('open', 0, 1000), account('closed', 800, 0)],
    [],
  );
  const ids = (filter) =>
    filterOrderTimeline(timeline, filter).map((entry) => entry.order.id);

  assert.deepEqual(ids('all'), ['preparing', 'delivered', 'cancelled']);
  assert.deepEqual(ids('active'), ['preparing']);
  assert.deepEqual(ids('delivered'), ['delivered']);
  assert.deepEqual(ids('unpaid'), ['preparing']);
  assert.deepEqual(ids('paid'), ['delivered']);
  assert.deepEqual(ids('cancelled'), ['cancelled']);
});

test('a just received order counts as in progress', () => {
  const timeline = buildOrderTimeline(
    [order('o1', 'submitted', 'a1')],
    [account('a1', 0, 500)],
    [],
  );

  assert.equal(filterOrderTimeline(timeline, 'active').length, 1);
});

test('falls back to the catalog name when the account does not list the product', () => {
  const named = withProductNames(
    order('o1', 'cancelled', 'a1', [
      { id: 'i1', productId: 'p9', quantity: 1 },
    ]),
    account('a1', 0, 0),
    [{ id: 'p9', name: 'Agua sin gas' }],
  );

  assert.equal(named.items[0].productName, 'Agua sin gas');
});
