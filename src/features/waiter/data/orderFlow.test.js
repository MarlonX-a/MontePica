import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextOrderAction, orderStatusLabel } from './orderFlow.js';

test('a received order is confirmed by starting its preparation', () => {
  assert.deepEqual(nextOrderAction('submitted'), {
    action: 'start-preparation',
    label: 'Confirmar e iniciar preparación',
    success: 'Pedido confirmado. Ya está en preparación.',
  });
});

test('an order in preparation is marked ready next', () => {
  assert.equal(nextOrderAction('preparing').action, 'ready');
  assert.equal(nextOrderAction('preparing').label, 'Marcar listo');
});

test('a ready order is marked delivered next', () => {
  assert.equal(nextOrderAction('ready').action, 'deliver');
  assert.equal(nextOrderAction('ready').label, 'Marcar entregado');
});

test('finished, cancelled or unknown orders have no next action', () => {
  assert.equal(nextOrderAction('delivered'), null);
  assert.equal(nextOrderAction('cancelled'), null);
  assert.equal(nextOrderAction('dispatched'), null);
  assert.equal(nextOrderAction(undefined), null);
});

test('order statuses read in Spanish and never as a raw code', () => {
  assert.equal(orderStatusLabel('submitted'), 'Recibido');
  assert.equal(orderStatusLabel('preparing'), 'En preparación');
  assert.equal(orderStatusLabel('ready'), 'Listo');
  assert.equal(orderStatusLabel('something-new'), 'En curso');
});

test('an order the waiter created is already confirmed, so it only starts preparation', () => {
  const next = nextOrderAction('submitted', { createdByStaff: true });

  assert.equal(next.action, 'start-preparation');
  assert.equal(next.label, 'Iniciar preparación');
});
