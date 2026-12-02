// Basic jump. Task T05. Contract: docs/SPEC.md section 6.3 (Basic row).

import { JUMP_SPEED } from './constants.js';

/** A new press = jump held this tick and not held last tick. While grounded, set vy up. */
export function applyJumps(world, inputs) {
  for (const c of world.chars) {
    const input = inputs ? inputs[c.id] : null;
    const held = input !== null && input !== undefined && input.jump === true;
    if (held && !c.jumpWasDown && c.grounded) c.vy = -JUMP_SPEED;
  }
}

/** Remember each character's jump key for the next tick. */
export function rememberJump(world, inputs) {
  for (const c of world.chars) {
    const input = inputs ? inputs[c.id] : null;
    c.jumpWasDown = input !== null && input !== undefined && input.jump === true;
  }
}
