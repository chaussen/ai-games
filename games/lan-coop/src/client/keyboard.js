// Keyboard keys -> game inputs. Task T06. Contract: docs/SPEC.md section 7.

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
  throw new Error('Not implemented yet: T06 createKeyboard');
}
