// Walking left and right against fixed things. Task T04. Contract: docs/SPEC.md section 6.5 (row T04).

import { WALK_SPEED } from './constants.js';
import { moveBlockedFixed } from './motion.js';

/** Direction a character walks this tick: 1 right, -1 left, or 0 for none. Only the value true counts. */
export function walkDir(input) {
  if (!input) return 0;
  const left = input.left === true;
  const right = input.right === true;
  if (left && !right) return -1;
  if (right && !left) return 1;
  return 0;
}

/** Characters that are walking, in id order (world.chars is already sorted by number). */
function walkers(world, inputs) {
  const list = [];
  for (const c of world.chars) {
    const d = walkDir(inputs ? inputs[c.id] : null);
    if (d !== 0) list.push({ body: c, d });
  }
  return list;
}

/** WALK_SPEED rounds. Each round, walking characters try one unit in id order. */
export function walkStep(world, inputs) {
  const moving = walkers(world, inputs);
  for (let round = 0; round < WALK_SPEED; round++) {
    for (const m of moving) {
      if (!moveBlockedFixed(world, m.body, m.d, 0)) m.body.x += m.d;
    }
  }
}
