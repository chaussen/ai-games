// Vertical motion: gravity and landing. Task T03. Contract: docs/SPEC.md sections 6.2 and 6.4.

import { GRAVITY, MAX_FALL } from './constants.js';
import { moveBlocked, moveBlockedFixed, supportOf, liftChain, bodiesOf } from './world.js';

/** Grow vy by gravity only (no move). Jump presses may override vy before moving. */
function growGravity(body) {
  body.vy = Math.min(body.vy + GRAVITY, MAX_FALL);
}

/** Move one body vertically by |vy| single units; blocked -> stop and vy = 0. */
function moveVertical(world, body) {
  if (body.vy === 0) return;
  if (body.vy < 0) return riseWithChain(world, body);
  for (let moved = 0; moved < body.vy; moved++) {
    if (moveBlocked(world, body, 0, 1, null)) {
      body.vy = 0;
      return;
    }
    body.y += 1;
  }
}

/** A rising body lifts its whole chain: check all members first; if any is blocked above, move none. */
function riseWithChain(world, body) {
  const units = -body.vy;
  for (let moved = 0; moved < units; moved++) {
    const chain = liftChain(world, [body]);
    if (chainBlockedUp(world, chain)) {
      body.vy = 0;
      return;
    }
    for (const m of chain) m.y -= 1;
  }
}

/** Would any chain member hit a fixed thing moving up? */
function chainBlockedUp(world, chain) {
  for (const m of chain) if (moveBlockedFixed(world, m, 0, -1)) return true;
  return false;
}

/** Order bodies from lowest to highest (largest y+h first), then id list order. */
function fallOrder(world) {
  // Same bottom: the stable sort keeps list order (characters before boxes).
  return bodiesOf(world).sort((a, b) => (b.y + b.h) - (a.y + a.h));
}

export function recomputeGrounded(world) {
  for (const b of bodiesOf(world)) b.grounded = supportOf(world, b) !== false;
}

/** Grow gravity on every body and hand back the move order (jump presses plug in here). */
export function beginVertical(world) {
  const order = fallOrder(world);
  for (const body of order) growGravity(body);
  return order;
}

/** Move the bodies in the given order vertically. */
export function moveInOrder(world, order) {
  for (const body of order) moveVertical(world, body);
}
