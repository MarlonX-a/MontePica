import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dineInMenuParams,
  participationView,
  pickActiveParticipation,
  tableLabel,
  tableOptions,
  tablePhrase,
  validateAlias,
} from './tableParticipation.js';

const participant = (id, status, extra = {}) => ({
  id,
  status,
  visitId: `v-${id}`,
  ...extra,
});

test('picks the newest participation that is still pending or approved', () => {
  const items = [
    participant('p3', 'rejected'),
    participant('p2', 'approved'),
    participant('p1', 'pending'),
  ];

  assert.equal(pickActiveParticipation(items).id, 'p2');
});

test('has no active participation when every one already ended', () => {
  const items = [participant('p2', 'finished'), participant('p1', 'cancelled')];

  assert.equal(pickActiveParticipation(items), null);
  assert.equal(pickActiveParticipation(undefined), null);
});

test('maps each participation status to the screen the client sees', () => {
  assert.equal(participationView(participant('p', 'pending')), 'waiting');
  assert.equal(participationView(participant('p', 'approved')), 'approved');
  assert.equal(participationView(participant('p', 'rejected')), 'rejected');
  assert.equal(participationView(participant('p', 'cancelled')), 'ended');
  assert.equal(participationView(participant('p', 'finished')), 'ended');
  assert.equal(participationView(null), 'loading');
});

test('names a table by its code', () => {
  assert.equal(tableLabel('M05'), 'Mesa M05');
  assert.equal(tableLabel('Mesa 3'), 'Mesa 3');
  assert.equal(tableLabel(''), 'Tu mesa');
  assert.equal(tableLabel(undefined), 'Tu mesa');
});

test('accepts a trimmed alias between 1 and 80 characters', () => {
  assert.deepEqual(validateAlias('  Ana  '), { alias: 'Ana', error: '' });
  assert.equal(validateAlias('   ').error, 'Escribe tu nombre.');
  assert.equal(
    validateAlias('a'.repeat(81)).error,
    'Usa un nombre de hasta 80 caracteres.',
  );
  assert.equal(validateAlias('a'.repeat(80)).error, '');
});

test('sorts tables by code in natural order and labels free or occupied', () => {
  const options = tableOptions([
    { tableId: 't10', tableCode: 'M10', status: 'occupied' },
    { tableId: 't2', tableCode: 'M2', status: 'free' },
  ]);

  assert.deepEqual(
    options.map((option) => option.tableCode),
    ['M2', 'M10'],
  );
  assert.equal(options[0].statusLabel, 'Libre');
  assert.equal(options[1].statusLabel, 'Ocupada');
  assert.equal(options[1].accessibilityLabel, 'Mesa M10, ocupada');
});

test('builds the dine-in menu params from an approved participation', () => {
  const params = dineInMenuParams(
    participant('p1', 'approved', { tableCode: 'M05' }),
  );

  assert.deepEqual(params, {
    service: 'dine-in',
    table: 'Mesa M05',
    visitId: 'v-p1',
  });
});

test('names a table inside a sentence', () => {
  assert.equal(tablePhrase('M05'), 'la mesa M05');
  assert.equal(tablePhrase('Mesa 3'), 'la mesa 3');
  assert.equal(tablePhrase(undefined), 'tu mesa');
});
