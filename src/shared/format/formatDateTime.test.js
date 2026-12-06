import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDateTime } from './formatDateTime.js';

test('formats a timestamp as day/month/year plus hour and minute, without seconds', () => {
  const localTimestamp = new Date(2026, 11, 6, 10, 5, 42).toISOString();
  const formatted = formatDateTime(localTimestamp).replace(/[\u00a0\u202f]/g, ' ');
  assert.equal(formatted, '06/12/2026, 10:05 a. m.');
});

test('returns a dash for missing or invalid input', () => {
  assert.equal(formatDateTime(null), '—');
  assert.equal(formatDateTime(undefined), '—');
  assert.equal(formatDateTime(''), '—');
  assert.equal(formatDateTime('not a date'), '—');
});
