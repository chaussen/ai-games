// Level events of step 6b: falls (T26); returns, key and finish come in T27-T29.
// Contract: docs/SPEC.md sections 6.1 and 14.3.

import { FALL_RETURN_TICKS, BOX_RETURN_TICKS } from './constants.js';

/** Does this body touch the bottom edge of the world? */
function atBottom(world, body) {
  return body.y + body.h === world.level.height;
}

/** Move every body of one list that touches the bottom edge into `out`, in list order. */
function takeFrom(world, list, kind, wait) {
  const kept = [];
  for (const body of list) {
    if (atBottom(world, body)) world.out.push({ id: body.id, kind, back: world.tick + wait });
    else kept.push(body);
  }
  return kept;
}

/**
 * SPEC 14.3: with an open bottom, every body with y + h === level.height falls out:
 * characters first in list order, then boxes in list order. Returns true if anything fell.
 */
export function takeFallen(world) {
  if (world.level.bottom !== 'open') return false;
  const before = world.out.length;
  world.chars = takeFrom(world, world.chars, 'char', FALL_RETURN_TICKS);
  world.boxes = takeFrom(world, world.boxes, 'box', BOX_RETURN_TICKS);
  return world.out.length > before;
}
