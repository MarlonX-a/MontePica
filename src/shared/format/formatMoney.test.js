import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney } from './formatMoney.js';

test('formats cents as an Ecuadorian dollar amount', () => {
  assert.equal(formatMoney(650), '$6,50');
});

test('keeps zero as a real amount', () => {
  assert.equal(formatMoney(0), '$0,00');
});

test('returns a dash for missing or invalid input', () => {
  assert.equal(formatMoney(null), '—');
  assert.equal(formatMoney(undefined), '—');
  assert.equal(formatMoney(Number.NaN), '—');
  assert.equal(formatMoney(Infinity), '—');
});
