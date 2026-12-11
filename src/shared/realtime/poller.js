// Runs `run` now and then every `intervalMs` until stopped. A failed run never stops the loop:
// the next tick retries, which is what a live screen needs on a flaky connection.
export function createPoller({ run, intervalMs, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let timer = null;
  let active = false;

  const schedule = () => {
    timer = setTimer(tick, intervalMs);
  };

  async function tick() {
    timer = null;
    try {
      await run();
    } catch {
      // The screen shows its own error state; polling keeps going.
    }
    if (active) schedule();
  }

  return {
    async start() {
      if (active) return;
      active = true;
      await tick();
    },
    stop() {
      active = false;
      if (timer !== null) clearTimer(timer);
      timer = null;
    },
  };
}
