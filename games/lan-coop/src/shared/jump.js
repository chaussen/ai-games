// Jumping, with forgiveness. Task T05 (basic) + T16 (buffer and coyote).
// Contract: docs/SPEC.md section 6.3.

import { JUMP_SPEED, JUMP_BUFFER_TICKS, COYOTE_TICKS } from './constants.js';

function jumpHeld(input) {
  return input !== null && input !== undefined && input.jump === true;
}

/** Update each character's buffer/coyote counters, then jump when either forgiveness applies. */
export function applyJumps(world, inputs) {
  for (const c of world.chars) {
    const held = jumpHeld(inputs ? inputs[c.id] : null);
    const pressed = held && !c.jumpWasDown;
    if (pressed) c.buffer = JUMP_BUFFER_TICKS;
    else if (c.buffer > 0) c.buffer -= 1;
    if (c.grounded) c.coyote = COYOTE_TICKS;
    else if (c.coyote > 0) c.coyote -= 1;
    if (c.buffer > 0 && (c.grounded || c.coyote > 0)) {
      c.vy = -JUMP_SPEED;
      c.buffer = 0;
      c.coyote = 0;
    }
  }
}

/** Remember each character's jump key for the next tick. */
export function rememberJump(world, inputs) {
  for (const c of world.chars) {
    c.jumpWasDown = jumpHeld(inputs ? inputs[c.id] : null);
  }
}
