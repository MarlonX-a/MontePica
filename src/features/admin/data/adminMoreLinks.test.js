import assert from 'node:assert/strict';
import { test } from 'node:test';
import { billingReadPermissions, getAdminMoreLinks } from './adminMoreLinks.js';

const keys = (permissions) => getAdminMoreLinks(permissions).map((link) => link.key);

test('always offers users and deliveries, in order', () => {
  assert.deepEqual(getAdminMoreLinks([]), [
    { key: 'users', label: 'Usuarios', href: '/admin/users' },
    { key: 'deliveries', label: 'Domicilios', href: '/admin/deliveries' },
  ]);
});

test('billing appears for each billing read permission and only for them', () => {
  for (const permission of billingReadPermissions) {
    assert.deepEqual(keys([permission]), ['users', 'billing', 'deliveries'], permission);
  }
  assert.deepEqual(keys(['inventory.read']), ['users', 'deliveries']);
});

test('billing read permissions list the four resources', () => {
  assert.deepEqual(
    [...billingReadPermissions].sort(),
    ['accounts.read', 'cancellations.read', 'refunds.read', 'settlements.read'],
  );
});

test('points appears for each rewards permission and only for them', () => {
  const rewards = ['points.read', 'points.configure', 'rewards.read', 'rewards.manage', 'redemptions.read', 'redemptions.manage'];
  for (const permission of rewards) {
    assert.deepEqual(keys([permission]), ['users', 'deliveries', 'rewards'], permission);
  }
  assert.deepEqual(keys(['points.write', 'refunds.execute']), ['users', 'deliveries']);
});

test('shows every link when all permissions are granted', () => {
  assert.deepEqual(keys(['accounts.read', 'points.read']), ['users', 'billing', 'deliveries', 'rewards']);
  assert.equal(getAdminMoreLinks(['points.read']).at(-1).href, '/admin/rewards');
});

test('tolerates missing permissions', () => {
  assert.deepEqual(keys(undefined), ['users', 'deliveries']);
});
