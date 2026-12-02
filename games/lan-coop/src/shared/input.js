// Keeps quick taps from being lost between ticks. Task T06. Contract: docs/SPEC.md section 7.

/** Returns { set(input), take(), clear() }. */
export function createInputLatch() {
  // `held` is what the last set() said is down now; `ever` remembers keys that were true in any set since the last take.
  let held = { left: false, right: false, jump: false };
  let ever = { left: false, right: false, jump: false };

  function on(input) {
    const src = input || {};
    held = {
      left: src.left === true,
      right: src.right === true,
      jump: src.jump === true,
    };
    ever.left = ever.left || held.left;
    ever.right = ever.right || held.right;
    ever.jump = ever.jump || held.jump;
  }

  function take() {
    const result = {
      left: ever.left || held.left,
      right: ever.right || held.right,
      jump: ever.jump || held.jump,
    };
    ever = { left: false, right: false, jump: false };
    return result;
  }

  function clear() {
    held = { left: false, right: false, jump: false };
    ever = { left: false, right: false, jump: false };
  }

  return { set: on, take, clear };
}
