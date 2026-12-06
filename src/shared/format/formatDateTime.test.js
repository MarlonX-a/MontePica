import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDateTime } from './formatDateTime.js';

process.env.TZ = 'America/Guayaquil';

test('formats a timestamp as day/month/year plus hour and minute, without seconds', () => {
  assert.equal(formatDateTime('2026-12-06T15:05:00Z'), '06/12/2026, 10:05 a. m.');
});

test('returns a dash for missing or invalid input', () => {
  assert.equal(formatDateTime(null), '—');
  assert.equal(formatDateTime(undefined), '—');
  assert.equal(formatDateTime(''), '—');
  assert.equal(formatDateTime('not a date'), '—');
});
