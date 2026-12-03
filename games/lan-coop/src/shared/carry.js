// Carrying riders: whatever rests on a moving thing moves with it. Task T09. Contract: docs/SPEC.md sections 6.2 and 6.6 (rule P-2).

import { isOnTopOf, overlapX } from './geom.js';
import { moveBlocked } from './motion.js';

/** The single thing a body rides on: supportBelow = largest overlapX, tie fixed before body. */
export function supportOf(world, body) {
  const below = [];
  for (const s of world.level.solids) if (isOnTopOf(body, s)) below.push({ thing: s, kind: 0 });
  for (const p of world.platforms) if (isOnTopOf(body, p)) below.push({ thing: p, kind: 1 });
  for (const b of [...world.chars, ...world.boxes]) {
    if (b !== body && isOnTopOf(body, b)) below.push({ thing: b, kind: 2 });
  }
  if (body.y + body.h === world.level.height) below.push({ thing: { x: body.x, y: body.y + body.h, w: body.w, h: 0 }, kind: 0 });

  let best = null;
  let bestOverlap = -1;
  for (const entry of below) {
    const ov = overlapX(body, entry.thing);
    if (ov > bestOverlap) {
      bestOverlap = ov;
      best = entry;
    }
  }
  return best === null ? false : best.thing;
}

/** Bodies that ride directly on the given body (its riders), found from positions BEFORE moving. */
function ridersOf(world, base) {
  const list = [];
  for (const b of [...world.chars, ...world.boxes]) {
    if (b === base) continue;
    if (supportOf(world, b) === base) list.push(b);
  }
  return list;
}

/** Every body resting directly or indirectly on the roots (the lift chain). Any weight. */
export function liftChain(world, roots) {
  const members = [...roots];
  const seen = new Set(roots.map((r) => r.id));
  for (let i = 0; i < members.length; i++) {
    for (const b of [...world.chars, ...world.boxes]) {
      if (!seen.has(b.id) && isOnTopOf(b, members[i])) {
        seen.add(b.id);
        members.push(b);
      }
    }
  }
  return members;
}

/** Ids of a moving chain plus the ids that move themselves, so neither blocks the other. */
function chainIds(chain, notRiders) {
  const ids = new Set();
  for (const m of chain) ids.add(m.id);
  if (notRiders) for (const id of notRiders) ids.add(id);
  return ids;
}

/** Move `base` by d in x, carrying its whole rider chain front-first. A blocked rider stays, and so do riders above it. */
/** `notRiders` (ids, or null): bodies that move themselves, so they are not riders here (section 6.5/6.6). */
export function carryMove(world, base, d, notRiders) {
  if (moveBlocked(world, base, d, 0, notRiders)) return false;
  base.x += d;
  // Riders move front-first: for d=1 largest x first, for d=-1 smallest x first.
  const chain = [base];
  for (let i = 0; i < chain.length; i++) {
    const on = chain[i];
    const riders = ridersOf(world, on);
    riders.sort((a, b) => d === 1 ? b.x - a.x : a.x - b.x);
    for (const r of riders) {
      if (notRiders && notRiders.has(r.id)) continue;
      if (!moveBlocked(world, r, d, 0, chainIds(chain, notRiders))) {
        r.x += d;
        chain.push(r);
      }
      // a blocked rider simply stays; its own riders will find it still there and also stay.
    }
  }
  return true;
}
