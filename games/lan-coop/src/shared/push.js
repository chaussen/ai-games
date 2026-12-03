// Which bodies move together when one unit walks: the push group, or nothing. Tasks T11 + T12.
// T12 replaces how pushGroup chooses that set; walkStep's round loop (and the carry) stay.
// Contract: docs/SPEC.md section 6.5 (rows T11/T12) and section 3.

import { isDirectlyAhead } from './geom.js';
import { fixedThings, moveBlocked } from './motion.js';
import { walkDir } from './walk.js';
import { CHAR_PUSH, IDLE_CHAR_LOAD, OPPOSING_CHAR_LOAD } from './constants.js';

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

/** Every body's id in a set, so a member never blocks another member. */
export function memberIds(members) {
  const ids = new Set();
  for (const m of members) ids.add(m.id);
  return ids;
}

/** The character record for a body, or null when it is a box. */
function asChar(world, body) {
  for (const c of world.chars) if (c === body) return c;
  return null;
}

/** Direction a character walks from its own keys: 1 right, -1 left, 0 for standing still. */
function dirOf(inputs, c) {
  return walkDir(inputs ? inputs[c.id] : null);
}

/** Ahead and Helpers of section 6.5, repeated until nothing new joins. Null if a fixed thing blocks any member. */
function group(world, walker, d, inputs) {
  const members = [walker];
  const ids = new Set([walker.id]);
  let grown = true;
  while (grown) {
    grown = false;
    for (let i = 0; i < members.length; i++) {
      const ahead = aheadOf(world, members[i], d);
      if (ahead.fixed > 0) return null;
      for (const b of ahead.bodies) if (!ids.has(b.id)) { ids.add(b.id); members.push(b); grown = true; }
    }
    for (const c of world.chars) {
      if (ids.has(c.id) || dirOf(inputs, c) !== d) continue;
      const ahead = aheadOf(world, c, d);
      if (ahead.fixed > 0) continue;
      for (const b of ahead.bodies) {
        if (!ids.has(b.id)) continue;
        ids.add(c.id);
        members.push(c);
        grown = true;
        break;
      }
    }
  }
  return members;
}

/** Section 6.5: the group moves only when its walking members' strength covers the load ahead. */
export function pushGroup(world, walker, d, inputs) {
  const members = group(world, walker, d, inputs);
  if (members === null) return null;

  // Riders are not members, so they add no strength and no load.
  let strength = 0;
  let load = 0;
  for (const m of members) {
    const c = asChar(world, m);
    if (c === null) { load += m.weight; continue; }
    const dir = dirOf(inputs, c);
    if (dir === d) strength += CHAR_PUSH;
    else if (dir === 0) load += IDLE_CHAR_LOAD;
    else load += OPPOSING_CHAR_LOAD;
  }
  if (strength < load) return null;

  const ids = memberIds(members);
  for (const m of members) if (moveBlocked(world, m, d, 0, ids)) return null;
  return members;
}
