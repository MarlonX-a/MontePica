import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getOperationStatus } from './dashboardMapper.js';

const all = ['operations.open', 'operations.closeCash', 'operations.closeDay'];
const openDay = { id: 'd1', status: 'open' };

test('without an operating day the next step is opening it', () => {
  assert.deepEqual(
    getOperationStatus({ operatingDay: null, cashRegister: null }, all),
    {
      title: 'Jornada sin abrir',
      detail: 'Abre la jornada para recibir pedidos.',
      action: { kind: 'openDay', label: 'Abrir jornada' },
    },
  );
});

test('with the day open and no cash the next step is opening the cash', () => {
  const status = getOperationStatus(
    { operatingDay: openDay, cashRegister: null },
    all,
  );
  assert.equal(status.title, 'Caja sin abrir');
  assert.deepEqual(status.action, { kind: 'openCash', label: 'Abrir caja' });
});

test('with day and cash open the next step is the day close', () => {
  const status = getOperationStatus(
    { operatingDay: openDay, cashRegister: { id: 'c1', status: 'open' } },
    all,
  );
  assert.equal(status.title, 'Jornada y caja abiertas');
  assert.deepEqual(status.action, { kind: 'closeCash', label: 'Cerrar caja' });
});

test('with the cash closed the next step is closing the day', () => {
  const status = getOperationStatus(
    { operatingDay: openDay, cashRegister: { id: 'c1', status: 'closed' } },
    all,
  );
  assert.equal(status.title, 'Caja cerrada');
  assert.deepEqual(status.action, { kind: 'close', label: 'Cerrar jornada' });
});

test('a closed day has nothing left to do', () => {
  const status = getOperationStatus(
    { operatingDay: { id: 'd1', status: 'closed' }, cashRegister: null },
    all,
  );
  assert.equal(status.title, 'Jornada cerrada');
  assert.equal(status.action, null);
});

test('hides an action the account cannot perform', () => {
  assert.equal(getOperationStatus({ operatingDay: null }, []).action, null);
  assert.equal(
    getOperationStatus(
      { operatingDay: openDay, cashRegister: { status: 'open' } },
      ['operations.open'],
    ).action,
    null,
  );
  assert.equal(
    getOperationStatus(
      { operatingDay: openDay, cashRegister: { status: 'closed' } },
      ['operations.closeCash'],
    ).action,
    null,
  );
});

test('unknown state when the operation could not be read', () => {
  assert.deepEqual(getOperationStatus(null, all), {
    title: 'Jornada no disponible',
    detail: '',
    action: null,
  });
});

test('a previous day left open must be closed before opening today', () => {
  const pendingDay = { id: 'd0', businessDate: '2026-12-11', status: 'open' };
  assert.deepEqual(
    getOperationStatus({ operatingDay: null, cashRegister: null }, all, pendingDay),
    {
      title: 'Jornada del 11 dic 2026 sin cerrar',
      detail: 'Ciérrala para poder abrir la jornada de hoy.',
      action: {
        kind: 'closePendingDay',
        label: 'Cerrar jornada del 11 dic 2026',
      },
    },
  );
});

test('a pending day without close permission offers no dead-end action', () => {
  const pendingDay = { id: 'd0', businessDate: '2026-12-11', status: 'open' };
  const status = getOperationStatus(
    { operatingDay: null },
    ['operations.open'],
    pendingDay,
  );
  assert.equal(status.title, 'Jornada del 11 dic 2026 sin cerrar');
  assert.equal(status.action, null);
});
