import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatBusinessDate } from './formatBusinessDate.js';

test('formats an operating day as a readable Spanish date', () => {
  assert.equal(formatBusinessDate('2026-12-06'), '6 dic 2026');
});

test('keeps the same calendar day regardless of the device time zone', () => {
  // new Date('2026-01-01') is UTC midnight, which would show 31 dic 2025 in Ecuador.
  assert.equal(formatBusinessDate('2026-01-01'), '1 ene 2026');
});

test('reads the calendar day from a full timestamp, as the inventory endpoint sends it', () => {
  // Ecuador midnight is 05:00 UTC; the day must stay the 6th, never become "2026-12-06T05:00...".
  assert.equal(formatBusinessDate('2026-12-06T05:00:00.000Z'), '6 dic 2026');
});

test('returns the fallback when the date is missing or malformed', () => {
  assert.equal(formatBusinessDate(undefined, 'Sin fecha'), 'Sin fecha');
  assert.equal(formatBusinessDate('06/12/2026', 'Sin fecha'), 'Sin fecha');
});
