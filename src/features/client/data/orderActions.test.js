import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cancellationRequestLabel,
  orderActionSet,
  orderCancellationAction,
  orderOriginLabel,
} from './orderActions.js';

const NOW = new Date('2026-12-11T15:00:00.000Z');
const local = (status, extra = {}) => ({
  id: 'o1',
  modality: 'local',
  status,
  canEdit: false,
  editableUntil: null,
  ...extra,
});
const request = (status, extra = {}) => ({
  id: `r-${status}`,
  status,
  createdAt: '2026-12-11T14:00:00.000Z',
  ...extra,
});

test('a received order inside its edit window can be changed or cancelled', () => {
  const order = local('submitted', {
    canEdit: true,
    editableUntil: '2026-12-11T15:04:00.000Z',
  });

  assert.deepEqual(orderActionSet({ order, now: NOW }), { kind: 'change' });
});

test('a received order whose edit window closed can only be cancelled', () => {
  const order = local('submitted', {
    canEdit: true,
    editableUntil: '2026-12-11T14:59:59.000Z',
  });

  assert.deepEqual(orderActionSet({ order, now: NOW }), { kind: 'cancel' });
});

test('the API refusing edits leaves only the cancellation', () => {
  assert.deepEqual(
    orderActionSet({ order: local('submitted', { canEdit: false }), now: NOW }),
    { kind: 'cancel' },
  );
});

test('an order in preparation offers to ask the waiter for cancellation', () => {
  const actions = orderActionSet({
    order: local('preparing'),
    requests: [],
    now: NOW,
  });

  assert.equal(actions.kind, 'requestCancellation');
  assert.equal(actions.lastRequest, null);
});

test('a pending cancellation request replaces every other action', () => {
  const actions = orderActionSet({
    order: local('ready'),
    requests: [request('pending')],
    now: NOW,
  });

  assert.equal(actions.kind, 'cancellationPending');
  assert.equal(actions.request.status, 'pending');
});

test('after a rejected request the client may ask again and sees the last answer', () => {
  const rejected = request('rejected', { rejectionReason: 'Ya está servido.' });
  const actions = orderActionSet({
    order: local('preparing'),
    requests: [rejected],
    now: NOW,
  });

  assert.equal(actions.kind, 'requestCancellation');
  assert.equal(actions.lastRequest.rejectionReason, 'Ya está servido.');
});

test('delivered and cancelled orders have no actions', () => {
  assert.equal(
    orderActionSet({ order: local('delivered'), now: NOW }).kind,
    'none',
  );
  assert.equal(
    orderActionSet({ order: local('cancelled'), now: NOW }).kind,
    'none',
  );
});

test('a delivery order with a transfer under review has no actions yet', () => {
  const order = { id: 'o1', modality: 'delivery', status: 'submitted' };
  const actions = orderActionSet({
    order,
    payments: [{ status: 'pendingVerification' }],
    now: NOW,
  });

  assert.equal(actions.kind, 'none');
  assert.match(actions.note, /transferencia está en revisión/);
});

test('keeps the previous cancellation rules for delivery orders', () => {
  const delivery = (status) => ({ modality: 'delivery', status });

  assert.equal(orderCancellationAction(delivery('submitted'), []), 'staff');
  assert.equal(
    orderCancellationAction(delivery('submitted'), [{ status: 'confirmed' }]),
    'request',
  );
  assert.equal(orderCancellationAction(delivery('preparing'), []), 'request');
  assert.equal(orderCancellationAction(delivery('dispatched'), []), null);
});

test('labels each cancellation request status in Spanish', () => {
  assert.equal(
    cancellationRequestLabel('pending'),
    'Tu solicitud de cancelación está en revisión.',
  );
  assert.equal(
    cancellationRequestLabel('approved'),
    'El mesero aprobó la cancelación.',
  );
  assert.equal(
    cancellationRequestLabel('rejected'),
    'El mesero rechazó la cancelación.',
  );
});

test('marks the orders the waiter added for the client', () => {
  assert.equal(
    orderOriginLabel({ createdByStaff: true }),
    'Agregado por el mesero',
  );
  assert.equal(orderOriginLabel({ createdByStaff: false }), null);
  assert.equal(orderOriginLabel({}), null);
});
