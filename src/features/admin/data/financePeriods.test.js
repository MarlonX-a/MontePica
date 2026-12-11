import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FINANCE_PERIODS,
  formatSeriesLabel,
  getPeriodRange,
  toIsoDate,
} from './financePeriods.js';

// Thursday 2026-12-10, 23:30 local time.
const thursday = new Date(2026, 11, 10, 23, 30);

test('formats the local calendar date, not the UTC one', () => {
  assert.equal(toIsoDate(thursday), '2026-12-10');
  assert.equal(toIsoDate(new Date(2026, 0, 5)), '2026-01-05');
});

test('offers today, week and month in that order', () => {
  assert.deepEqual(
    FINANCE_PERIODS.map(({ value, label }) => [value, label]),
    [
      ['today', 'Hoy'],
      ['week', 'Semana'],
      ['month', 'Mes'],
    ],
  );
});

test('today covers a single day', () => {
  assert.deepEqual(getPeriodRange('today', thursday), {
    from: '2026-12-10',
    to: '2026-12-10',
    groupBy: 'day',
  });
});

test('week starts on Monday and is grouped by day', () => {
  assert.deepEqual(getPeriodRange('week', thursday), {
    from: '2026-12-07',
    to: '2026-12-10',
    groupBy: 'day',
  });
});

test('week on a Sunday goes back to the previous Monday', () => {
  assert.deepEqual(getPeriodRange('week', new Date(2026, 11, 13, 9)), {
    from: '2026-12-07',
    to: '2026-12-13',
    groupBy: 'day',
  });
});

test('week on a Monday starts that same day', () => {
  assert.equal(
    getPeriodRange('week', new Date(2026, 11, 7, 0, 5)).from,
    '2026-12-07',
  );
});

test('week crossing a year boundary keeps the right month and year', () => {
  assert.equal(getPeriodRange('week', new Date(2027, 0, 2)).from, '2026-12-28');
});

test('month starts on day one and is grouped by week', () => {
  assert.deepEqual(getPeriodRange('month', thursday), {
    from: '2026-12-01',
    to: '2026-12-10',
    groupBy: 'week',
  });
});

test('an unknown period falls back to today', () => {
  assert.deepEqual(
    getPeriodRange('year', thursday),
    getPeriodRange('today', thursday),
  );
});

test('labels series periods in short Spanish', () => {
  assert.equal(formatSeriesLabel('2026-12-07'), '7 dic');
  assert.equal(formatSeriesLabel('2026-12'), 'dic');
  assert.equal(formatSeriesLabel('2026-W50'), 'Sem 50');
  assert.equal(formatSeriesLabel('2026-12-07T05:00:00.000Z'), '7 dic');
  assert.equal(formatSeriesLabel('otro'), 'otro');
  assert.equal(formatSeriesLabel(undefined), '');
});
