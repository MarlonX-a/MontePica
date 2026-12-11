import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDeliveryCheckout } from './deliveryCheckout.js';

const request = (id, status, usableToday = false) => ({
  id,
  status,
  usableToday,
});

test('offers the most recent request approved for today as the delivery address', () => {
  const checkout = getDeliveryCheckout([
    request('pending-1', 'pending'),
    request('approved-new', 'approved', true),
    request('approved-old', 'approved', true),
  ]);

  assert.equal(checkout.approvedRequest.id, 'approved-new');
  assert.equal(checkout.shouldAskForAddress, false);
});

test('ignores approved requests that cannot be used today', () => {
  const checkout = getDeliveryCheckout([
    request('approved-yesterday', 'approved', false),
  ]);

  assert.equal(checkout.approvedRequest, undefined);
  assert.equal(checkout.shouldAskForAddress, true);
});

test('hides the address form while a request is still under review', () => {
  const checkout = getDeliveryCheckout([
    request('pending-1', 'pending'),
    request('rejected-1', 'rejected'),
  ]);

  assert.equal(checkout.pendingRequest.id, 'pending-1');
  assert.equal(checkout.shouldAskForAddress, false);
});

test('asks for an address when only rejected or cancelled requests exist', () => {
  const checkout = getDeliveryCheckout([
    request('rejected-1', 'rejected'),
    request('cancelled-1', 'cancelled'),
  ]);

  assert.equal(checkout.approvedRequest, undefined);
  assert.equal(checkout.pendingRequest, undefined);
  assert.equal(checkout.shouldAskForAddress, true);
});

test('asks for an address when the client has no requests', () => {
  assert.equal(getDeliveryCheckout([]).shouldAskForAddress, true);
});
