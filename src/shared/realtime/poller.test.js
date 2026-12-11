import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPoller } from './poller.js';

function fakeClock() {
  const timers = new Map();
  let next = 1;
  return {
    timers,
    setTimer: (fn, ms) => { const id = next++; timers.set(id, { fn, ms }); return id; },
    clearTimer: (id) => timers.delete(id),
    tick: async () => { const [[id, { fn }]] = [...timers]; timers.delete(id); await fn(); },
  };
}

test('runs immediately on start and again after each interval', async () => {
  const clock = fakeClock();
  let runs = 0;
  const poller = createPoller({ run: async () => { runs += 1; }, intervalMs: 5000, ...clock });

  await poller.start();
  assert.equal(runs, 1);
  assert.equal([...clock.timers.values()][0].ms, 5000);

  await clock.tick();
  assert.equal(runs, 2);
});

test('stops scheduling after stop', async () => {
  const clock = fakeClock();
  let runs = 0;
  const poller = createPoller({ run: async () => { runs += 1; }, intervalMs: 5000, ...clock });

  await poller.start();
  poller.stop();

  assert.equal(clock.timers.size, 0);
  assert.equal(runs, 1);
});

test('keeps polling after a failed run', async () => {
  const clock = fakeClock();
  let runs = 0;
  const poller = createPoller({ run: async () => { runs += 1; throw new Error('red'); }, intervalMs: 5000, ...clock });

  await poller.start();
  await clock.tick();

  assert.equal(runs, 2);
  assert.equal(clock.timers.size, 1);
});

test('does not start twice', async () => {
  const clock = fakeClock();
  let runs = 0;
  const poller = createPoller({ run: async () => { runs += 1; }, intervalMs: 5000, ...clock });

  await poller.start();
  await poller.start();

  assert.equal(runs, 1);
  assert.equal(clock.timers.size, 1);
});
