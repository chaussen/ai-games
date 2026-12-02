// Vertical motion: gravity and landing. Task T03. Contract: docs/SPEC.md sections 6.2 and 6.4.

import { GRAVITY, MAX_FALL } from './constants.js';
import { isOnTopOf } from './geom.js';
import { liftChain } from './carry.js';

/** The four world edges as fixed rectangles just outside the play area. */
function edgeRects(level) {
  const w = level.width;
  const h = level.height;
  return [
    { x: -1, y: 0, w: 1, h: h },
    { x: w, y: 0, w: 1, h: h },
    { x: 0, y: -1, w: w, h: 1 },
    { x: 0, y: h, w: w, h: 1 },
  ];
}

/** Fixed things a body must never enter: solids, platforms and the world edges. */
export function fixedThings(world) {
  return [...world.level.solids, ...world.platforms, ...edgeRects(world.level)];
}

/** "Is moving this body by dx,dy (one unit) blocked by a fixed thing only?" (T04 walking.) */
export function moveBlockedFixed(world, body, dx, dy) {
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  for (const f of fixedThings(world)) if (hit(r, f)) return true;
  return false;
}

/** "Is moving this body by dx,dy (one unit) blocked?" Blocked = would overlap a fixed thing or any body. */
export function moveBlocked(world, body, dx, dy, ignoreIds) {
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  for (const f of fixedThings(world)) if (hit(r, f)) return true;
  for (const b of [...world.chars, ...world.boxes]) {
    if (b === body) continue;
    if (ignoreIds && ignoreIds.has(b.id)) continue;
    if (hit(r, b)) return true;
  }
  return false;
}

/** "What is directly below this body?" The support: largest overlapX, tie by kind then list order. */
export function supportBelow(world, body) {
  const below = [];
  for (const s of world.level.solids) if (isOnTopOf(body, s)) below.push({ thing: s, kind: 0 });
  for (const p of world.platforms) if (isOnTopOf(body, p)) below.push({ thing: p, kind: 1 });
  for (const b of [...world.chars, ...world.boxes]) {
    if (b !== body && isOnTopOf(body, b)) below.push({ thing: b, kind: 2 });
  }
  // The world's bottom edge counts as support when it touches the body's base.
  const bottom = { x: body.x, y: body.y + body.h, w: body.w, h: 0 };
  if (body.y + body.h === world.level.height) below.push({ thing: bottom, kind: 0 });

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

function hit(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function overlapX(a, b) {
  const lo = a.x > b.x ? a.x : b.x;
  const hi = (a.x + a.w) < (b.x + b.w) ? (a.x + a.w) : (b.x + b.w);
  return hi - lo > 0 ? hi - lo : 0;
}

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
  const bodies = [...world.chars, ...world.boxes];
  bodies.sort((a, b) => {
    const da = b.y + b.h - (a.y + a.h);
    if (da !== 0) return da;
    const ca = world.chars.includes(a) ? 0 : 1;
    const cb = world.chars.includes(b) ? 0 : 1;
    if (ca !== cb) return ca - cb;
    return 0;
  });
  return bodies;
}

export function recomputeGrounded(world) {
  for (const b of [...world.chars, ...world.boxes]) b.grounded = supportBelow(world, b) !== false;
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
