// Carrying riders: whatever rests on a moving thing moves with it. Task T09. Contract: docs/SPEC.md sections 6.2 and 6.6 (rule P-2).

import { bodiesOf, moveBlocked, supportMap } from './world.js';

/** Ids of a moving chain plus the ids that move themselves, so neither blocks the other. */
function chainIds(chain, notRiders) {
  const ids = new Set();
  for (const m of chain) ids.add(m.id);
  if (notRiders) for (const id of notRiders) ids.add(id);
  return ids;
}

/**
 * Move `base` by d in x, carrying its whole rider chain front-first. A blocked rider stays, and so do riders above it.
 * `notRiders` (ids, or null): bodies that move themselves, so they are not riders here (section 6.5/6.6).
 * `support` (from supportMap, taken before the whole group moved): section 6.6 decides supports once.
 */
export function carryMove(world, base, d, notRiders, support = supportMap(world)) {
  if (moveBlocked(world, base, d, 0, notRiders)) return false;
  base.x += d;
  // Riders move front-first: for d=1 largest x first, for d=-1 smallest x first.
  const chain = [base];
  for (let i = 0; i < chain.length; i++) {
    const on = chain[i];
    const riders = bodiesOf(world).filter(
      (b) => b !== on && support.get(b) === on && !(notRiders && notRiders.has(b.id)),
    );
    riders.sort((a, b) => (d === 1 ? b.x - a.x : a.x - b.x));
    for (const r of riders) {
      if (!moveBlocked(world, r, d, 0, chainIds(chain, notRiders))) {
        r.x += d;
        chain.push(r);
      }
    }
  }
  return true;
}
