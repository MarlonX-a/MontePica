import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySubmitFailure,
  SUBMIT_ACTION_LABELS,
} from './submitFailure.js';

const httpError = (status, message) => ({
  response: { status, data: message ? { message } : {} },
});

test('a network error is uncertain and offers a single retry', () => {
  const failure = classifySubmitFailure({
    request: {},
    message: 'Network Error',
  });

  assert.equal(failure.uncertain, true);
  assert.equal(failure.action, 'retry');
  assert.match(failure.message, /no se duplicará/);
});

test('a 500 without explanation is uncertain', () => {
  const failure = classifySubmitFailure(httpError(500));

  assert.equal(failure.uncertain, true);
  assert.equal(failure.action, 'retry');
});

test('a 409 is definitive and shows the reason from the API', () => {
  const failure = classifySubmitFailure(
    httpError(409, 'No hay inventario suficiente.'),
  );

  assert.equal(failure.uncertain, false);
  assert.equal(failure.action, 'dismiss');
  assert.equal(failure.message, 'No hay inventario suficiente.');
});

test('a 400 with several validation messages joins them into one message', () => {
  const failure = classifySubmitFailure(
    httpError(400, ['Cantidad inválida.', 'Producto inactivo.']),
  );

  assert.equal(failure.uncertain, false);
  assert.equal(failure.message, 'Cantidad inválida. Producto inactivo.');
});

test('a 408 is still a 4xx and therefore definitive', () => {
  assert.equal(classifySubmitFailure(httpError(408)).uncertain, false);
});

test('a 403 explains that the waiter has not confirmed the table yet', () => {
  const failure = classifySubmitFailure(httpError(403));

  assert.equal(failure.uncertain, false);
  assert.match(failure.message, /mesero/);
});

test('an expired session asks to sign in again', () => {
  const failure = classifySubmitFailure(httpError(401));

  assert.equal(failure.uncertain, false);
  assert.equal(failure.action, 'login');
});

test('disabled transfers is a definitive 503 with no retry', () => {
  const failure = classifySubmitFailure(
    httpError(503, 'Las transferencias están deshabilitadas.'),
  );

  assert.equal(failure.uncertain, false);
  assert.equal(failure.action, 'dismiss');
  assert.match(failure.message, /pedidos a domicilio no están disponibles/);
});

test('a 503 without an API message stays uncertain', () => {
  assert.equal(classifySubmitFailure(httpError(503)).uncertain, true);
});

test('every action has a visible label', () => {
  for (const action of ['retry', 'login', 'dismiss']) {
    assert.ok(SUBMIT_ACTION_LABELS[action]);
  }
});
