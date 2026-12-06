import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countLabel } from './countLabel.js';

test('uses the singular noun for exactly one item', () => {
  assert.equal(countLabel(1, 'producto', 'productos'), '1 producto');
});

test('uses the plural noun for zero items', () => {
  assert.equal(countLabel(0, 'pedido', 'pedidos'), '0 pedidos');
});

test('uses the plural noun for more than one item', () => {
  assert.equal(countLabel(6, 'producto', 'productos'), '6 productos');
});

test('treats a missing count as zero instead of printing undefined', () => {
  assert.equal(countLabel(undefined, 'producto', 'productos'), '0 productos');
});
