// Keyboard keys -> game inputs. Task T06. Contract: docs/SPEC.md section 7.

import { createInputLatch } from '../shared/input.js';

export const LOCAL_BINDINGS = {
  c1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'] },
  c2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'] },
};
export const LAN_BINDINGS = {
  me: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp', 'Space'] },
};
export const RESET_KEY = 'KeyR';

/** Returns { keyDown(code), keyUp(code), take(), current(), releaseAll() }. */
export function createKeyboard(bindings) {
  const names = Object.keys(bindings);
  const latches = {};
  for (const name of names) latches[name] = createInputLatch();
  const heldCodes = new Set();

  /** Is this code bound to any action of any name? */
  function isBound(code) {
    for (const name of names) {
      const actions = bindings[name];
      for (const key of ['left', 'right', 'jump']) if (actions[key].includes(code)) return true;
    }
    return false;
  }

  /** The current held state for one name, derived from the set of held codes. */
  function nameState(name) {
    const actions = bindings[name];
    const down = (codes) => codes.some((code) => heldCodes.has(code));
    return { left: down(actions.left), right: down(actions.right), jump: down(actions.jump) };
  }

  /** After a key change, feed every latch so taps are remembered per name. */
  function refresh() {
    for (const name of names) latches[name].set(nameState(name));
  }

  return {
    keyDown: (code) => {
      if (!isBound(code)) return false;
      heldCodes.add(code);
      refresh();
      return true;
    },
    keyUp: (code) => {
      if (!isBound(code)) return false;
      heldCodes.delete(code);
      refresh();
      return true;
    },
    take: () => Object.fromEntries(names.map((name) => [name, latches[name].take()])),
    current: () => Object.fromEntries(names.map((name) => [name, nameState(name)])),
    releaseAll: () => {
      heldCodes.clear();
      for (const name of names) latches[name].clear();
    },
  };
}
