import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cashChange, cashSuggestions, parseCashCents } from './cashChange.js';

test('suggests the exact amount and the usual bills above it', () => {
  assert.deepEqual(cashSuggestions(1850), [1850, 2000, 5000, 10000]);
});

test('does not repeat a bill that equals the exact amount', () => {
  assert.deepEqual(cashSuggestions(2000), [2000, 5000, 10000]);
});

test('rounds up to the next five dollars when no bill is close', () => {
  assert.deepEqual(cashSuggestions(12350), [12350, 12500, 13000, 15000]);
});

test('nothing to suggest when nothing is due', () => {
  assert.deepEqual(cashSuggestions(0), []);
});

test('parses whole dollars into cents', () => {
  assert.equal(parseCashCents('20'), 2000);
});

test('accepts a comma or a dot as the decimal separator', () => {
  assert.equal(parseCashCents('12,50'), 1250);
  assert.equal(parseCashCents('12.5'), 1250);
});

test('ignores surrounding spaces and a dollar sign', () => {
  assert.equal(parseCashCents(' $ 7.25 '), 725);
});

test('rejects empty, negative, zero, letters and more than two decimals', () => {
  for (const value of [
    '',
    '   ',
    '-5',
    '0',
    '0,00',
    'abc',
    '1.234',
    '1,2,3',
    undefined,
  ]) {
    assert.equal(
      parseCashCents(value),
      null,
      `expected null for ${JSON.stringify(value)}`,
    );
  }
});

test('avoids floating point drift on cents', () => {
  assert.equal(parseCashCents('0.29'), 29);
  assert.equal(parseCashCents('19.99'), 1999);
});

test('returns the change when the cash covers the amount due', () => {
  assert.deepEqual(cashChange(1850, 2000), {
    isEnough: true,
    changeCents: 150,
    missingCents: 0,
  });
});

test('exact cash leaves no change', () => {
  assert.deepEqual(cashChange(1850, 1850), {
    isEnough: true,
    changeCents: 0,
    missingCents: 0,
  });
});

test('reports what is missing when the cash is short by one cent', () => {
  assert.deepEqual(cashChange(1850, 1849), {
    isEnough: false,
    changeCents: 0,
    missingCents: 1,
  });
});

test('without a valid amount received nothing is enough', () => {
  assert.deepEqual(cashChange(1850, null), {
    isEnough: false,
    changeCents: 0,
    missingCents: 1850,
  });
});
