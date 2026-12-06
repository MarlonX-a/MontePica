import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderEventLabel } from './orderEventLabel.js';

test('translates a known order event into plain Spanish', () => {
  assert.equal(orderEventLabel('order.ready'), 'Pedido marcado como listo');
  assert.equal(orderEventLabel('order.cancel'), 'Pedido cancelado');
});

test('falls back to a generic label for unknown or missing events', () => {
  assert.equal(orderEventLabel('order.mystery'), 'Actualización del pedido');
  assert.equal(orderEventLabel(undefined), 'Actualización del pedido');
});
