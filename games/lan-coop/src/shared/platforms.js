// Moving platforms. Tasks T14 + T15. Contract: docs/SPEC.md section 6.7.
// T14: stop rather than crush. T15: carry the riders, never overlap them.

import { isOnTopOf, overlaps } from './geom.js';
import { supportOf, liftChain } from './carry.js';

const bodies = (world) => [...world.chars, ...world.boxes];

function platePressed(world, id) {
  const plate = world.plates.find((p) => p.id === id);
  return plate !== undefined && plate.pressed;
}

function outsideWorld(world, r) {
  return r.x < 0 || r.y < 0 || r.x + r.w > world.level.width || r.y + r.h > world.level.height;
}

/** Would the platform area at x,y hit a solid, another platform or the world edge? */
function platformBlockedAt(world, platform, x, y) {
  const r = { x, y, w: platform.w, h: platform.h };
  if (outsideWorld(world, r)) return true;
  for (const s of world.level.solids) if (overlaps(r, s)) return true;
  for (const p of world.platforms) if (p !== platform && overlaps(r, p)) return true;
  return false;
}

/** Would this body at dx,dy hit a fixed thing (not the ignored platform)? */
function fixedBlockedAt(world, body, dx, dy, ignorePlatform) {
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  if (outsideWorld(world, r)) return true;
  for (const s of world.level.solids) if (overlaps(r, s)) return true;
  for (const p of world.platforms) if (p !== ignorePlatform && overlaps(r, p)) return true;
  return false;
}

/** Fixed things or any body whose id is not in ignoreIds. */
function bodyBlockedAt(world, body, dx, dy, ignoreIds, ignorePlatform) {
  if (fixedBlockedAt(world, body, dx, dy, ignorePlatform)) return true;
  const r = { x: body.x + dx, y: body.y + dy, w: body.w, h: body.h };
  for (const b of bodies(world)) {
    if (b === body || (ignoreIds && ignoreIds.has(b.id))) continue;
    if (overlaps(r, b)) return true;
  }
  return false;
}

/** Bodies whose support is `base`, found from the positions before anything moves. */
function directRiders(world, base) {
  return bodies(world).filter((b) => b !== base && supportOf(world, b) === base);
}

/** The whole rider tree under the platform: children by id, plus every rider in the tree. */
function riderTree(world, platform) {
  const children = new Map();
  const all = [];
  const queue = [platform];
  for (let i = 0; i < queue.length; i++) {
    const riders = directRiders(world, queue[i]);
    children.set(queue[i].id, riders);
    for (const rider of riders) {
      all.push(rider);
      queue.push(rider);
    }
  }
  return { children, all };
}

/** One unit up: lift the chain of every body directly on top; stop if anyone would hit a fixed thing. */
function stepUp(world, platform) {
  const tops = bodies(world).filter((b) => isOnTopOf(b, platform));
  const chain = liftChain(world, tops);
  const ny = platform.y - 1;
  if (platformBlockedAt(world, platform, platform.x, ny)) return false;
  const chainIds = new Set(chain.map((b) => b.id));
  for (const member of chain) if (fixedBlockedAt(world, member, 0, -1, platform)) return false;
  const r = { x: platform.x, y: ny, w: platform.w, h: platform.h };
  for (const b of bodies(world)) if (!chainIds.has(b.id) && overlaps(r, b)) return false;
  platform.y = ny;
  for (const member of chain) member.y -= 1;
  return true;
}

/** One unit down: move the platform, then its former riders bottom first; blocked riders stay. */
function stepDown(world, platform) {
  const tree = riderTree(world, platform);
  const ny = platform.y + 1;
  if (platformBlockedAt(world, platform, platform.x, ny)) return false;
  const r = { x: platform.x, y: ny, w: platform.w, h: platform.h };
  for (const b of bodies(world)) if (overlaps(r, b)) return false;
  platform.y = ny;
  const moving = new Set([platform.id]);
  const order = tree.all.slice().sort((a, b) => b.y - a.y);
  for (const rider of order) {
    if (bodyBlockedAt(world, rider, 0, 1, moving, platform)) continue;
    rider.y += 1;
    moving.add(rider.id);
  }
  return true;
}

/** §6.6: riders move front first; a blocked rider stays, and so do the riders on it. */
function carryRiders(world, platform, d, tree) {
  const moved = new Set([platform.id]);
  const queue = [platform];
  for (let i = 0; i < queue.length; i++) {
    const children = (tree.children.get(queue[i].id) || []).filter((b) => !moved.has(b.id));
    children.sort((a, b) => (d === 1 ? b.x - a.x : a.x - b.x));
    for (const rider of children) {
      if (bodyBlockedAt(world, rider, d, 0, moved, platform)) continue;
      rider.x += d;
      moved.add(rider.id);
      queue.push(rider);
    }
  }
}

/** One unit sideways: move the platform, then carry its riders. A held rider does not stop the platform. */
function stepSide(world, platform, d) {
  const tree = riderTree(world, platform);
  const riderIds = new Set(tree.all.map((b) => b.id));
  const nx = platform.x + d;
  if (platformBlockedAt(world, platform, nx, platform.y)) return false;
  const r = { x: nx, y: platform.y, w: platform.w, h: platform.h };
  for (const b of bodies(world)) if (!riderIds.has(b.id) && overlaps(r, b)) return false;
  platform.x = nx;
  carryRiders(world, platform, d, tree);
  return true;
}

/** Move one platform up to `speed` single units toward target, stopping early when blocked. */
function stepToward(world, platform, speed, target) {
  const dx = Math.sign(target.x - platform.x);
  const dy = Math.sign(target.y - platform.y);
  for (let moved = 0; moved < speed; moved++) {
    if (platform.x === target.x && platform.y === target.y) return;
    const ok = dy < 0 ? stepUp(world, platform) : dy > 0 ? stepDown(world, platform) : stepSide(world, platform, dx);
    if (!ok) return;
  }
}

/** Step 2 of a tick: read the plates (already recomputed), then move platforms in level order. */
export function movePlatforms(world) {
  for (let i = 0; i < world.platforms.length; i++) {
    const platform = world.platforms[i];
    const spec = world.level.platforms[i];
    const target = spec.plates.some((id) => platePressed(world, id)) ? spec.to : spec.from;
    stepToward(world, platform, spec.speed, target);
  }
}
