// Turns elapsed milliseconds into a number of 60 Hz ticks. Task T06. Contract: docs/SPEC.md section 7.

/** Returns { advance(elapsedMs) }. */
export function createStepper({ tickMs = 1000 / 60, maxTicks = 5 } = {}) {
  let store = 0;

  function advance(elapsedMs) {
    if (typeof elapsedMs !== 'number' || !Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
    store += elapsedMs;
    const fit = Math.floor(store / tickMs);
    if (fit > maxTicks) {
      store = 0;
      return maxTicks;
    }
    store -= fit * tickMs;
    return fit;
  }

  return { advance };
}
