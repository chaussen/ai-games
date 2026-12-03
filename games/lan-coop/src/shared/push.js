// Which bodies move together when one unit walks: the push group, or nothing. Task T11.
// T12 replaces how pushGroup chooses that set; walkStep's round loop (and the carry) stay.
// Contract: docs/SPEC.md section 6.5 (row T11) and section 3.

import { isDirectlyAhead } from './geom.js';
import { fixedThings, moveBlocked } from './motion.js';

/** Fixed things and bodies touching a body's side in direction d, from positions before any move. */
function aheadOf(world, body, d) {
  let fixed = 0;
  const bodies = [];
  for (const f of fixedThings(world)) if (isDirectlyAhead(body, f, d)) fixed++;
  for (const b of [...world.chars, ...world.boxes]) {
    if (b !== body && isDirectlyAhead(body, b, d)) bodies.push(b);
  }
  return { fixed, bodies };
}

/** A character walks only when exactly one of left/right is held (section 6.5). */
function walking(inputs, id) {
  const input = inputs ? inputs[id] : null;
  if (!input) return false;
  const left = input.left === true;
  const right = input.right === true;
  return left !== right;
}

/** One light thing for T11: a box of weight 1, or a character who is not walking. */
function light(world, body, inputs) {
  for (const c of world.chars) if (c === body) return !walking(inputs, body.id);
  return body.weight === 1;
}

/** Every body's id in a set, so a member never blocks another member. */
function memberIds(members) {
  const ids = new Set();
  for (const m of members) ids.add(m.id);
  return ids;
}

/** T11 rule: the walker, plus the one light thing directly ahead if it is free to move. */
export function pushGroup(world, walker, d, inputs) {
  const inFront = aheadOf(world, walker, d);
  if (inFront.fixed > 0) return null;
  if (inFront.bodies.length > 1) return null;

  const members = [walker];
  if (inFront.bodies.length === 1) {
    const target = inFront.bodies[0];
    if (!light(world, target, inputs)) return null;
    const beyond = aheadOf(world, target, d);
    if (beyond.fixed > 0 || beyond.bodies.length > 0) return null;
    members.push(target);
  }
  for (const m of members) if (moveBlocked(world, m, d, 0, memberIds(members))) return null;
  return members;
}
