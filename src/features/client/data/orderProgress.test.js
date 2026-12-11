import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrderSteps,
  orderStatusLabel,
  statusChangeMessage,
  stepTimes,
} from './orderProgress.js';

const states = (progress) =>
  progress.steps.map((step) => `${step.label}:${step.state}`);

test('a received dine-in order has the first step current and the rest upcoming', () => {
  const progress = getOrderSteps({ status: 'submitted', modality: 'local' });

  assert.deepEqual(states(progress), [
    'Recibido:current',
    'En preparación:upcoming',
    'Listo:upcoming',
    'Entregado:upcoming',
  ]);
  assert.equal(progress.isCancelled, false);
});

test('a ready order marks received and preparing as done', () => {
  const progress = getOrderSteps({ status: 'ready', modality: 'local' });

  assert.deepEqual(states(progress), [
    'Recibido:done',
    'En preparación:done',
    'Listo:current',
    'Entregado:upcoming',
  ]);
});

test('a delivered order has every step done', () => {
  const progress = getOrderSteps({ status: 'delivered', modality: 'local' });

  assert.ok(progress.steps.every((step) => step.state === 'done'));
  assert.equal(progress.isFinished, true);
});

test('a delivery order adds the on-the-way step before delivered', () => {
  const progress = getOrderSteps({
    status: 'dispatched',
    modality: 'delivery',
  });

  assert.deepEqual(states(progress), [
    'Recibido:done',
    'En preparación:done',
    'Listo:done',
    'En camino:current',
    'Entregado:upcoming',
  ]);
});

test('a cancelled order reports cancellation and no current step', () => {
  const progress = getOrderSteps({ status: 'cancelled', modality: 'local' });

  assert.equal(progress.isCancelled, true);
  assert.equal(progress.isFinished, true);
  assert.ok(progress.steps.every((step) => step.state !== 'current'));
});

test('labels every API status in Spanish and hides unknown codes', () => {
  assert.equal(orderStatusLabel('submitted'), 'Recibido');
  assert.equal(orderStatusLabel('preparing'), 'En preparación');
  assert.equal(orderStatusLabel('ready'), 'Listo');
  assert.equal(orderStatusLabel('dispatched'), 'En camino');
  assert.equal(orderStatusLabel('delivered'), 'Entregado');
  assert.equal(orderStatusLabel('cancelled'), 'Cancelado');
  assert.equal(orderStatusLabel('weird'), 'En proceso');
});

test('announces when the order starts being prepared', () => {
  assert.equal(
    statusChangeMessage('submitted', 'preparing'),
    '¡Tu pedido ya se está preparando!',
  );
});

test('announces ready, on the way, delivered and cancelled', () => {
  assert.equal(
    statusChangeMessage('preparing', 'ready'),
    '¡Tu pedido está listo!',
  );
  assert.equal(
    statusChangeMessage('ready', 'dispatched'),
    'Tu pedido va en camino.',
  );
  assert.equal(
    statusChangeMessage('ready', 'delivered'),
    '¡Pedido entregado! Buen provecho.',
  );
  assert.equal(
    statusChangeMessage('submitted', 'cancelled'),
    'Tu pedido fue cancelado.',
  );
});

test('stays quiet on the first load and when the status did not change', () => {
  assert.equal(statusChangeMessage(undefined, 'preparing'), null);
  assert.equal(statusChangeMessage('preparing', 'preparing'), null);
});

test('takes the time of the latest event that reached each status', () => {
  const times = stepTimes([
    { newStatus: 'submitted', occurredAt: '2026-12-11T15:00:00.000Z' },
    { newStatus: 'preparing', occurredAt: '2026-12-11T15:05:00.000Z' },
    { newStatus: 'submitted', occurredAt: '2026-12-11T15:02:00.000Z' },
  ]);

  assert.equal(times.submitted, '2026-12-11T15:02:00.000Z');
  assert.equal(times.preparing, '2026-12-11T15:05:00.000Z');
  assert.equal(times.ready, undefined);
});

test('returns no times when the history is missing', () => {
  assert.deepEqual(stepTimes(undefined), {});
});
