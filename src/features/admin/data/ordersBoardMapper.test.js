import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ORDER_MODALITY_FILTERS,
  elapsedLabel,
  itemsSummary,
  nextOrderAction,
  orderStatus,
  orderWho,
  statusFiltersFor,
} from './ordersBoardMapper.js';

const manage = ['orders.manage'];

test('modality filter is Todos, Salón, Domicilio', () => {
  assert.deepEqual(
    ORDER_MODALITY_FILTERS.map(({ value, label }) => [value, label]),
    [
      ['all', 'Todos'],
      ['local', 'Salón'],
      ['delivery', 'Domicilio'],
    ],
  );
});

test('status chips in kitchen order; "En camino" only when delivery can appear', () => {
  assert.deepEqual(
    statusFiltersFor('all').map(({ label }) => label),
    [
      'Todos',
      'Por confirmar',
      'En cocina',
      'Listos',
      'En camino',
      'Entregados',
      'Cancelados',
    ],
  );
  assert.deepEqual(
    statusFiltersFor('delivery').map(({ value }) => value),
    [
      '',
      'submitted',
      'preparing',
      'ready',
      'dispatched',
      'delivered',
      'cancelled',
    ],
  );
  assert.equal(
    statusFiltersFor('local').some(({ value }) => value === 'dispatched'),
    false,
  );
});

test('status words and tones per order', () => {
  assert.deepEqual(orderStatus('submitted'), {
    label: 'Por confirmar',
    tone: 'warning',
  });
  assert.deepEqual(orderStatus('preparing'), {
    label: 'En cocina',
    tone: 'info',
  });
  assert.deepEqual(orderStatus('ready'), { label: 'Listo', tone: 'success' });
  assert.deepEqual(orderStatus('dispatched'), {
    label: 'En camino',
    tone: 'info',
  });
  assert.deepEqual(orderStatus('delivered'), {
    label: 'Entregado',
    tone: 'neutral',
  });
  assert.deepEqual(orderStatus('cancelled'), {
    label: 'Cancelado',
    tone: 'danger',
  });
  assert.deepEqual(orderStatus('otro'), { label: 'otro', tone: 'neutral' });
});

test('who and where for table and delivery orders', () => {
  assert.equal(
    orderWho({ modality: 'local' }, { tableCode: 'M05', alias: 'Ana' }),
    'M05 · Ana',
  );
  assert.equal(orderWho({ modality: 'local' }, { tableCode: 'M05' }), 'M05');
  assert.equal(orderWho({ modality: 'local' }, {}), 'Salón');
  assert.equal(
    orderWho(
      { modality: 'delivery' },
      { delivery: { recipientName: 'Ana', address: 'Barbasquillo, calle 3' } },
    ),
    'Domicilio · Ana, Barbasquillo, calle 3',
  );
  assert.equal(orderWho({ modality: 'delivery' }, {}), 'Domicilio');
});

test('items summary names up to three products and counts the rest', () => {
  const names = new Map([
    ['a', 'Ceviche mixto'],
    ['b', 'Limonada'],
    ['c', 'Cola'],
    ['d', 'Agua'],
  ]);
  const nameFor = (id) => names.get(id);
  assert.equal(
    itemsSummary(
      [
        { productId: 'a', quantity: 2 },
        { productId: 'b', quantity: 1 },
      ],
      nameFor,
    ),
    '2 Ceviche mixto, 1 Limonada',
  );
  assert.equal(
    itemsSummary(
      ['a', 'b', 'c', 'd', 'x'].map((productId) => ({
        productId,
        quantity: 1,
      })),
      nameFor,
    ),
    '1 Ceviche mixto, 1 Limonada, 1 Cola +2 más',
  );
  assert.equal(
    itemsSummary([{ productId: 'x', quantity: 1 }], nameFor),
    '1 Producto',
  );
  assert.equal(itemsSummary([], nameFor), 'Sin productos');
});

test('elapsed time is short and never negative', () => {
  const now = new Date('2026-12-10T20:00:00Z');
  assert.equal(elapsedLabel('2026-12-10T19:59:40Z', now), 'ahora');
  assert.equal(elapsedLabel('2026-12-10T19:55:00Z', now), '5 min');
  assert.equal(elapsedLabel('2026-12-10T18:55:00Z', now), '1 h 05 min');
  assert.equal(elapsedLabel('2026-12-10T20:03:00Z', now), 'ahora');
  assert.equal(elapsedLabel(undefined, now), '');
});

test('next action follows the kitchen flow for each modality', () => {
  assert.deepEqual(
    nextOrderAction({ status: 'submitted', modality: 'local' }, manage),
    { action: 'start-preparation', label: 'Iniciar preparación' },
  );
  assert.deepEqual(
    nextOrderAction({ status: 'preparing', modality: 'local' }, manage),
    { action: 'ready', label: 'Marcar listo' },
  );
  assert.deepEqual(
    nextOrderAction({ status: 'ready', modality: 'local' }, manage),
    { action: 'deliver', label: 'Marcar entregado' },
  );
  assert.deepEqual(
    nextOrderAction({ status: 'ready', modality: 'delivery' }, manage),
    { action: 'dispatch', label: 'Enviar a domicilio' },
  );
  assert.deepEqual(
    nextOrderAction({ status: 'dispatched', modality: 'delivery' }, manage),
    { action: 'deliver', label: 'Marcar entregado' },
  );
  assert.equal(
    nextOrderAction({ status: 'delivered', modality: 'local' }, manage),
    null,
  );
  assert.equal(
    nextOrderAction({ status: 'cancelled', modality: 'local' }, manage),
    null,
  );
});

test('without orders.manage there is no action', () => {
  assert.equal(
    nextOrderAction({ status: 'submitted', modality: 'local' }, [
      'orders.read',
    ]),
    null,
  );
});

test('a table order left unstarted on an earlier day can only be cancelled', () => {
  const pastDay = { isPastDay: true };
  assert.equal(
    nextOrderAction({ status: 'submitted', modality: 'local' }, manage, pastDay),
    null,
  );
  assert.deepEqual(
    nextOrderAction({ status: 'preparing', modality: 'local' }, manage, pastDay),
    { action: 'ready', label: 'Marcar listo' },
  );
  assert.deepEqual(
    nextOrderAction({ status: 'ready', modality: 'local' }, manage, pastDay),
    { action: 'deliver', label: 'Marcar entregado' },
  );
});
