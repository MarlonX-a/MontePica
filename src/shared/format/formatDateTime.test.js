import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDateTime, formatTime } from './formatDateTime.js';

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

test('formats only the hour and minute of a timestamp', () => {
  const localTimestamp = new Date(2026, 11, 6, 15, 4, 59).toISOString();
  const formatted = formatTime(localTimestamp).replace(/[\u00a0\u202f]/g, ' ');
  assert.equal(formatted, '03:04 p. m.');
  assert.equal(formatTime('not a date'), '—');
});
