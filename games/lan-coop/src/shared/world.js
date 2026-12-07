// Shared questions about the world: what is fixed, what blocks a move, what supports a body.
// Every other physics file asks these questions here, so there is exactly one answer to each.
// Contract: docs/SPEC.md sections 5, 6.2, 6.4 and 6.5.

import { U, CHAR_W, CHAR_H } from './constants.js';
import { overlaps, overlapX, isOnTopOf } from './geom.js';

/** Characters then boxes: the list order used for every tie between bodies. */
export function bodiesOf(world) {
  return [...world.chars, ...world.boxes];
}

/** The four world edges as fixed rectangles just outside the play area. */
function edgeRects(level) {
  const w = level.width;
  const h = level.height;
  return [
    { x: -1, y: 0, w: 1, h },
    { x: w, y: 0, w: 1, h },
    { x: 0, y: -1, w, h: 1 },
    { x: 0, y: h, w, h: 1 },
  ];
}

/** Fixed things a body must never enter: solids, platforms and the world edges. */
export function fixedThings(world) {
  return [...world.level.solids, ...world.platforms, ...edgeRects(world.level)];
}

/** Would moving this body by dx,dy overlap a fixed thing? */
export function moveBlockedFixed(world, body, dx, dy) {
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  for (const f of fixedThings(world)) if (overlaps(r, f)) return true;
  return false;
}

/** Would moving this body by dx,dy overlap a fixed thing or a body whose id is not in ignoreIds? */
export function moveBlocked(world, body, dx, dy, ignoreIds) {
  if (moveBlockedFixed(world, body, dx, dy)) return true;
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  for (const b of bodiesOf(world)) {
    if (b === body || (ignoreIds && ignoreIds.has(b.id))) continue;
    if (overlaps(r, b)) return true;
  }
  return false;
}

/**
 * Section 6.2: the support of a body is the thing directly below it with the largest overlapX.
 * Ties: world edge or solid first, then platform, then body; same kind in list order.
 * Candidates are pushed in exactly that order and only a strictly larger overlap replaces the best.
 * Returns the thing, or false when nothing is below.
 */
export function supportOf(world, body) {
  const below = [];
  if (body.y + body.h === world.level.height) below.push({ x: body.x, y: world.level.height, w: body.w, h: 0 });
  for (const s of world.level.solids) if (isOnTopOf(body, s)) below.push(s);
  for (const p of world.platforms) if (isOnTopOf(body, p)) below.push(p);
  for (const b of bodiesOf(world)) if (b !== body && isOnTopOf(body, b)) below.push(b);

  let best = false;
  let bestOverlap = 0;
  for (const thing of below) {
    const ov = overlapX(body, thing);
    if (ov > bestOverlap) {
      bestOverlap = ov;
      best = thing;
    }
  }
  return best;
}

/** Every body's support, decided once from the current positions (section 6.6 step 1). */
export function supportMap(world) {
  const map = new Map();
  for (const b of bodiesOf(world)) map.set(b, supportOf(world, b));
  return map;
}

/** Section 6.4: the roots plus every body resting directly or indirectly on them. Any weight. */
export function liftChain(world, roots) {
  const members = [...roots];
  const seen = new Set(roots.map((r) => r.id));
  for (let i = 0; i < members.length; i++) {
    for (const b of bodiesOf(world)) {
      if (!seen.has(b.id) && isOnTopOf(b, members[i])) {
        seen.add(b.id);
        members.push(b);
      }
    }
  }
  return members;
}

/** Direction a character walks from its keys: 1 right, -1 left, 0 for none. Only the value true counts. */
export function walkDir(input) {
  if (!input) return 0;
  const left = input.left === true;
  const right = input.right === true;
  if (left && !right) return -1;
  if (right && !left) return 1;
  return 0;
}

/** Ids of characters in play and out, sorted by the number in the id (SPEC 14.2). */
export function allCharIds(world) {
  const ids = [...world.chars.map((c) => c.id), ...world.out.filter((o) => o.kind === 'char').map((o) => o.id)];
  return ids.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

/** Sort a chars array by the number in its id (c2 before c10). */
export function sortChars(chars) {
  chars.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return chars;
}

/** A fresh character at x,y with the standard body (SPEC 5): used at creation, add and return. */
export function freshChar(id, x, y) {
  return { id, x, y, w: CHAR_W, h: CHAR_H, vy: 0, grounded: false, jumpWasDown: false, coyote: 0, buffer: 0 };
}

/** A fresh box at its own level rect (a copy, so reset and replay never share objects). */
export function freshBox(b) {
  return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, weight: b.weight, vy: 0, grounded: false };
}

/** Does this rect overlap a solid, platform, box or character? (SPEC 5 and 14.4) */
export function placeTaken(world, rect) {
  const blockers = [...world.level.solids, ...world.platforms, ...bodiesOf(world)];
  return blockers.some((b) => overlaps(rect, b));
}

/**
 * SPEC 5 placement for character `id`, used by addCharacter and by resetWorld:
 * its own spawn, moving up 100 at a time while y >= 0, then the other spawns in list order.
 * Returns {x, y} or null when there is no free place.
 */
export function placeAtSpawn(world, id, w, h) {
  const spawns = world.level.spawns;
  const own = Number(id.slice(1)) - 1;
  const order = [own, ...spawns.keys()].filter((i, n) => n === 0 || i !== own);
  for (const i of order) {
    const x = spawns[i].x;
    for (let y = spawns[i].y; y >= 0; y -= U) if (!placeTaken(world, { x, y, w, h })) return { x, y };
  }
  return null;
}

/**
 * SPEC 14.4 character return: the top of the column the character fell down, y = 0, still falling.
 * Returns {x, y} or null while anything occupies that place (the caller waits a tick and asks again).
 */
export function placeAtTop(world, x, w, h) {
  const rect = { x, y: 0, w, h };
  return placeTaken(world, rect) ? null : { x, y: 0 };
}
