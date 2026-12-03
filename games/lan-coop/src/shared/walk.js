// Walking left and right in rounds: each walking character moves with its push group and carries riders.
// Tasks T04 + T09 + T11. Contract: docs/SPEC.md section 6.5 (rows T04/T08/T09/T11) and section 6.6.

import { WALK_SPEED } from './constants.js';
import { carryMove } from './carry.js';
import { pushGroup, memberIds } from './push.js';

/** Direction a character walks this tick: 1 right, -1 left, or 0 for none. Only the value true counts. */
export function walkDir(input) {
  if (!input) return 0;
  const left = input.left === true;
  const right = input.right === true;
  if (left && !right) return -1;
  if (right && !left) return 1;
  return 0;
}

/** Move every member 1 unit, front first, so each carries its own riders. A member never rides another member. */
function moveGroup(world, members, d) {
  const ids = memberIds(members);
  const order = members.slice().sort((a, b) => (d === 1 ? b.x - a.x : a.x - b.x));
  for (const m of order) carryMove(world, m, d, ids);
}

/** WALK_SPEED rounds. Each round, walking characters try one unit in id order with their push group. */
export function walkStep(world, inputs) {
  const walkers = [];
  for (const c of world.chars) {
    const d = walkDir(inputs ? inputs[c.id] : null);
    if (d !== 0) walkers.push({ body: c, d });
  }
  for (let round = 0; round < WALK_SPEED; round++) {
    // A character that already moved as a member of an earlier group this round is skipped (section 6.5).
    const moved = new Set();
    for (const m of walkers) {
      if (moved.has(m.body.id)) continue;
      const members = pushGroup(world, m.body, m.d, inputs);
      if (members === null) continue;
      moveGroup(world, members, m.d);
      for (const b of members) moved.add(b.id);
    }
  }
}
