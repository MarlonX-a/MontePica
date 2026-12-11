import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elapsedLabel } from './elapsedTime.js';

const now = new Date('2026-12-11T18:30:00Z');

test('less than a minute reads as just now', () => {
  assert.equal(elapsedLabel('2026-12-11T18:29:31Z', now), 'recién');
});

test('minutes read as "hace N min"', () => {
  assert.equal(elapsedLabel('2026-12-11T18:29:00Z', now), 'hace 1 min');
  assert.equal(elapsedLabel('2026-12-11T18:25:00Z', now), 'hace 5 min');
  assert.equal(elapsedLabel('2026-12-11T17:31:00Z', now), 'hace 59 min');
});

test('an hour or more shows hours and minutes', () => {
  assert.equal(elapsedLabel('2026-12-11T17:30:00Z', now), 'hace 1 h');
  assert.equal(elapsedLabel('2026-12-11T17:05:00Z', now), 'hace 1 h 25 min');
});

test('a missing, invalid or future date has no label', () => {
  assert.equal(elapsedLabel(null, now), '');
  assert.equal(elapsedLabel('not a date', now), '');
  assert.equal(elapsedLabel('2026-12-11T18:35:00Z', now), 'recién');
});
