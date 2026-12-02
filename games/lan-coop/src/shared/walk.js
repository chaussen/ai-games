// Walking left and right, carrying riders. Tasks T04 + T09. Contract: docs/SPEC.md section 6.5 (rows T04/T08/T09).

import { WALK_SPEED } from './constants.js';
import { carryMove } from './carry.js';

/** Direction a character walks this tick: 1 right, -1 left, or 0 for none. Only the value true counts. */
export function walkDir(input) {
  if (!input) return 0;
  const left = input.left === true;
  const right = input.right === true;
  if (left && !right) return -1;
  if (right && !left) return 1;
  return 0;
}

/** WALK_SPEED rounds. Each round, walking characters try one unit in id order; each carries its riders. */
export function walkStep(world, inputs) {
  const walkers = [];
  for (const c of world.chars) {
    const d = walkDir(inputs ? inputs[c.id] : null);
    if (d !== 0) walkers.push({ body: c, d });
  }
  for (let round = 0; round < WALK_SPEED; round++) {
    for (const m of walkers) carryMove(world, m.body, m.d);
  }
}
