import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientRow } from './clientMapper.js';

const user = {
  id: 'u1',
  name: 'Ana',
  lastName: 'Mendoza',
  email: 'ana@correo.ec',
  phone: '0991234567',
  clientId: 'c1',
  active: true,
};

test('shows full name, phone or email, and available points', () => {
  assert.deepEqual(
    clientRow(user, { availablePoints: 120, pendingPoints: 0 }),
    {
      id: 'u1',
      clientId: 'c1',
      name: 'Ana Mendoza',
      contact: '0991234567',
      points: '120 puntos',
      inactive: false,
    },
  );
});

test('falls back to the email and mentions pending points', () => {
  const row = clientRow(
    { ...user, phone: null, lastName: '' },
    { availablePoints: 1, pendingPoints: 30 },
  );
  assert.equal(row.name, 'Ana');
  assert.equal(row.contact, 'ana@correo.ec');
  assert.equal(row.points, '1 punto · 30 por acreditar');
});

test('without points data the points line is empty; suspended clients are flagged', () => {
  const row = clientRow({ ...user, active: false }, null);
  assert.equal(row.points, '');
  assert.equal(row.inactive, true);
});
