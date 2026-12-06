import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMenuServiceContext } from './menuServiceContext.js';

test('defaults to delivery when the menu opens without route params (Menú tab)', () => {
  const context = getMenuServiceContext({});

  assert.equal(context.service, 'delivery');
  assert.equal(context.isDineIn, false);
  assert.equal(context.label, 'Pedido a domicilio');
  assert.equal(context.visitId, undefined);
});

test('keeps the dine-in visit and table from a scanned table', () => {
  const context = getMenuServiceContext({ service: 'dine-in', table: 'Mesa 4', visitId: 'visit-1' });

  assert.deepEqual(context, {
    service: 'dine-in',
    table: 'Mesa 4',
    visitId: 'visit-1',
    isDineIn: true,
    label: 'Mesa 4 · Servicio en salón',
  });
});

test('labels dine-in without a table name as generic salon service', () => {
  const context = getMenuServiceContext({ service: 'dine-in', visitId: 'visit-1' });

  assert.equal(context.label, 'Servicio en salón');
});

test('reads the first value when expo-router passes params as arrays', () => {
  const context = getMenuServiceContext({ service: ['dine-in'], table: ['Mesa 2'], visitId: ['visit-9'] });

  assert.equal(context.service, 'dine-in');
  assert.equal(context.table, 'Mesa 2');
  assert.equal(context.visitId, 'visit-9');
});

test('drops table and visit ids for delivery so they never leak into the cart', () => {
  const context = getMenuServiceContext({ service: 'delivery', table: 'Mesa 1', visitId: 'stale' });

  assert.equal(context.table, undefined);
  assert.equal(context.visitId, undefined);
});
