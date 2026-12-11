import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deliveryTotals,
  getDeliveryCheckout,
  usableAddresses,
} from './deliveryCheckout.js';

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

  assert.equal(checkout.address.id, 'approved-new');
  assert.equal(checkout.stage, 'ready');
});

test('uses the address the client picked when it is still usable today', () => {
  const requests = [
    request('approved-new', 'approved', true),
    request('approved-old', 'approved', true),
  ];

  assert.equal(
    getDeliveryCheckout(requests, 'approved-old').address.id,
    'approved-old',
  );
});

test('falls back to the newest usable address when the picked one expired', () => {
  const requests = [
    request('approved-new', 'approved', true),
    request('approved-old', 'approved', false),
  ];

  assert.equal(
    getDeliveryCheckout(requests, 'approved-old').address.id,
    'approved-new',
  );
});

test('ignores approved requests that cannot be used today', () => {
  const checkout = getDeliveryCheckout([
    request('approved-yesterday', 'approved', false),
  ]);

  assert.equal(checkout.address, null);
  assert.equal(checkout.stage, 'missing');
});

test('shows the address under review while it waits for approval', () => {
  const checkout = getDeliveryCheckout([
    request('pending-1', 'pending'),
    request('rejected-1', 'rejected'),
  ]);

  assert.equal(checkout.pendingRequest.id, 'pending-1');
  assert.equal(checkout.stage, 'review');
});

test('asks for an address when only rejected or cancelled requests exist', () => {
  const checkout = getDeliveryCheckout([
    request('rejected-1', 'rejected'),
    request('cancelled-1', 'cancelled'),
  ]);

  assert.equal(checkout.stage, 'missing');
});

test('asks for an address when the client has no requests', () => {
  assert.equal(getDeliveryCheckout([]).stage, 'missing');
});

test('lists only the addresses approved and usable today', () => {
  const addresses = usableAddresses([
    request('a', 'approved', true),
    request('b', 'approved', false),
    request('c', 'pending'),
    request('d', 'approved', true),
  ]);

  assert.deepEqual(
    addresses.map((item) => item.id),
    ['a', 'd'],
  );
});

test('adds the shipping fee to the products for the total', () => {
  assert.deepEqual(deliveryTotals(850, 150), {
    productsCents: 850,
    shippingCents: 150,
    totalCents: 1000,
  });
});

test('treats an unknown fee as zero instead of breaking the total', () => {
  assert.equal(deliveryTotals(850, undefined).totalCents, 850);
});
