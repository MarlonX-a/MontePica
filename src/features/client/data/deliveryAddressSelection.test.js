import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getSelectedAddressId,
  selectAddress,
  subscribeToAddressSelection,
} from './deliveryAddressSelection.js';

test('remembers the address picked by each client', () => {
  selectAddress('client-a', 'address-1');
  selectAddress('client-b', 'address-2');

  assert.equal(getSelectedAddressId('client-a'), 'address-1');
  assert.equal(getSelectedAddressId('client-b'), 'address-2');
  assert.equal(getSelectedAddressId('client-c'), null);
});

test('notifies subscribers when the pick changes and stops after unsubscribing', () => {
  let calls = 0;
  const unsubscribe = subscribeToAddressSelection(() => {
    calls += 1;
  });

  selectAddress('client-a', 'address-3');
  unsubscribe();
  selectAddress('client-a', 'address-4');

  assert.equal(calls, 1);
  assert.equal(getSelectedAddressId('client-a'), 'address-4');
});
