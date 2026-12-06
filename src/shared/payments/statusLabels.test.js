import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settlementStatusLabel, transferStatusLabel } from './statusLabels.js';

test('settlement statuses read as Spanish singular labels', () => {
  assert.equal(settlementStatusLabel('pending'), 'Pendiente');
  assert.equal(settlementStatusLabel('settled'), 'Cobrada');
  assert.equal(settlementStatusLabel('cancelled'), 'Anulada');
});

test('transfer statuses read as Spanish labels', () => {
  assert.equal(transferStatusLabel('pendingVerification'), 'Por verificar');
  assert.equal(transferStatusLabel('confirmed'), 'Confirmada');
  assert.equal(transferStatusLabel('rejected'), 'Rechazada');
});

test('unknown or missing codes never leak to the screen', () => {
  assert.equal(settlementStatusLabel('weird'), 'En revisión');
  assert.equal(settlementStatusLabel(undefined), 'En revisión');
  assert.equal(transferStatusLabel('weird'), 'En revisión');
  assert.equal(transferStatusLabel(null), 'En revisión');
});
