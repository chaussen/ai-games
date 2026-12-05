// The ONLY public door into the physics. Tests, host and pages import from here.
// You may split the inside into other files in src/shared/. Contract: docs/SPEC.md sections 5 and 6.

import { CHAR_W, CHAR_H } from './constants.js';
import { overlaps } from './geom.js';
import { recomputePlates } from './plates.js';
import { movePlatforms } from './platforms.js';
import { beginVertical, moveInOrder, recomputeGrounded } from './motion.js';
import { walkStep } from './walk.js';
import { applyJumps, rememberJump } from './jump.js';
import { bodiesOf, supportOf, allCharIds } from './world.js';
import { takeFallen } from './events.js';

export { allCharIds };

/** A character id must be c1..c<maxCharacters>, never repeated. Returns the number in the id. */
function checkIds(level, ids) {
  const max = level.maxCharacters;
  const seen = new Set();
  for (const id of ids) {
    if (!/^c\d+$/.test(id)) throw new Error(`bad character id ${id}`);
    const n = Number(id.slice(1));
    if (n < 1 || n > max) throw new Error(`character id ${id} out of range`);
    if (seen.has(id)) throw new Error(`repeated character id ${id}`);
    seen.add(id);
  }
}

function numId(id) {
  return Number(id.slice(1));
}

/** Sort a chars array by the number in its id (c2 before c10). */
export function sortChars(chars) {
  chars.sort((a, b) => numId(a.id) - numId(b.id));
  return chars;
}

/** A fresh character at x,y with the standard body. */
function makeChar(id, x, y) {
  return { id, x, y, w: CHAR_W, h: CHAR_H, vy: 0, grounded: false, jumpWasDown: false, coyote: 0, buffer: 0 };
}

export function createWorld(level, options = {}) {
  const ids = options.ids || defaultIds(level);
  checkIds(level, ids);
  const world = { tick: 0, level };
  world.chars = [];
  for (const id of ids) {
    const spawn = level.spawns[numId(id) - 1];
    world.chars.push(makeChar(id, spawn.x, spawn.y));
  }
  sortChars(world.chars);

  // Boxes are copied from the level so reset and replay never share objects.
  world.boxes = level.boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, weight: b.weight, vy: 0, grounded: false }));
  world.platforms = level.platforms.map((p) => ({ id: p.id, x: p.from.x, y: p.from.y, w: p.w, h: p.h }));
  world.plates = level.plates.map((p) => ({ id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, pressed: false }));

  world.out = [];
  world.key = level.key ? { x: level.key.x, y: level.key.y, w: level.key.w, h: level.key.h, carrier: null } : null;
  world.finished = false;

  recomputeGrounded(world);
  recomputePlates(world);
  return world;
}

function defaultIds(level) {
  const ids = [];
  for (let n = 1; n <= level.minCharacters; n++) ids.push(`c${n}`);
  return ids;
}

/** Advance the world by exactly one tick. Changes `world` and returns it. */
export function step(world, inputs = {}) {
  world.tick += 1;
  recomputePlates(world);
  movePlatforms(world);
  recomputeGrounded(world);
  const order = beginVertical(world);
  applyJumps(world, inputs);
  moveInOrder(world, order);
  walkStep(world, inputs);
  recomputeGrounded(world);
  recomputePlates(world);
  rememberJump(world, inputs);
  levelEvents(world);
  return world;
}

/** Step 6b (SPEC 6.1): falls first; grounded and pressed are recomputed if anything fell. */
function levelEvents(world) {
  if (takeFallen(world)) {
    recomputeGrounded(world);
    recomputePlates(world);
  }
}

/** A new plain object with exactly the listed keys; cannot change the world. */
export function snapshot(world) {
  return {
    tick: world.tick,
    chars: world.chars.map((c) => ({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, grounded: c.grounded })),
    boxes: world.boxes.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, weight: b.weight })),
    platforms: world.platforms.map((p) => ({ id: p.id, x: p.x, y: p.y, w: p.w, h: p.h })),
    plates: world.plates.map((p) => ({ id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, pressed: p.pressed })),
    out: world.out.map((o) => ({ id: o.id, kind: o.kind, back: o.back })),
    key: world.key ? { x: world.key.x, y: world.key.y, w: world.key.w, h: world.key.h, carrier: world.key.carrier } : null,
    finished: world.finished !== false,
  };
}

/** Same checks as createWorld for a single new id; also throws if the id is already present. */
function checkNewId(world, id) {
  const level = world.level;
  if (!/^c\d+$/.test(id)) throw new Error(`bad character id ${id}`);
  const n = Number(id.slice(1));
  if (n < 1 || n > level.maxCharacters) throw new Error(`character id ${id} out of range`);
  if (allCharIds(world).includes(id)) throw new Error(`character ${id} already present`);
}

/** The area for a new body at x,y, tested against solids, platforms, boxes and characters. */
function freeSpot(world, w, h, x, y) {
  const r = { x, y, w, h };
  const blockers = [...world.level.solids, ...world.platforms, ...bodiesOf(world)];
  for (const b of blockers) if (overlaps(r, b)) return false;
  return true;
}

/** Try a spawn: place at it, else move up 100 at a time while y >= 0. Returns {x,y} or null. */
function trySpawn(world, sx, sy) {
  let y = sy;
  while (y >= 0) {
    if (freeSpot(world, CHAR_W, CHAR_H, sx, y)) return { x: sx, y };
    y -= CHAR_H;
  }
  return null;
}

export function addCharacter(world, id) {
  checkNewId(world, id);
  const level = world.level;
  const own = numId(id) - 1;
  const order = [own];
  for (let i = 0; i < level.spawns.length; i++) if (i !== own) order.push(i);
  let spot = null;
  for (const idx of order) {
    spot = trySpawn(world, level.spawns[idx].x, level.spawns[idx].y);
    if (spot) break;
  }
  if (!spot) throw new Error(`no free place for ${id}`);
  const made = makeChar(id, spot.x, spot.y);
  world.chars.push(made);
  sortChars(world.chars);
  made.grounded = supportOf(world, made) !== false;
  return made;
}

export function removeCharacter(world, id) {
  const index = world.chars.findIndex((c) => c.id === id);
  const outIndex = world.out.findIndex((o) => o.kind === 'char' && o.id === id);
  if (index < 0 && outIndex < 0) return false;
  if (index >= 0) world.chars.splice(index, 1);
  else world.out.splice(outIndex, 1);
  if (world.key && world.key.carrier === id) world.key.carrier = null;
  return true;
}

/** A new world from the same level with the same character ids. */
export function resetWorld(world) {
  return createWorld(world.level, { ids: allCharIds(world) });
}
