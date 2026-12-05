// LOCKED FILE. Shared test helpers.
import assert from 'node:assert/strict';
import { CHAR_W, CHAR_H } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step } from '../../src/shared/sim.js';

export const FLOOR_Y = 1700;                 // top surface of the standard test floor
export const GROUND = FLOOR_Y - CHAR_H;      // y of a character standing on that floor

export const R = { right: true };
export const L = { left: true };
export const J = { jump: true };
export const RJ = { right: true, jump: true };
export const LJ = { left: true, jump: true };

/** rect shorthand */
export const rect = (id, x, y, w, h) => ({ id, x, y, w, h });
export const box = (id, x, y, weight = 1, w = 100, h = 100) => ({ id, x, y, w, h, weight });

/** Build raw level data. `chars` is a list of [x, y] spawn points, one per starting character. */
export function makeLevel({ width = 3200, height = 1800, floor = true, solids = [], chars = [[100, GROUND]], boxes = [], plates = [], platforms = [], bottom, key, door } = {}) {
  const max = Math.max(4, chars.length);
  const spawns = chars.map(([x, y]) => ({ x, y }));
  for (let i = spawns.length; i < max; i++) spawns.push({ x: 100 + i * 200, y: 0 });
  const data = {
    name: 'test', width, height, minCharacters: chars.length, maxCharacters: max, spawns,
    solids: [...(floor ? [rect('floor', 0, FLOOR_Y, width, height - FLOOR_Y)] : []), ...solids],
    boxes, plates, platforms,
  };
  // P3 fields are added only when asked for, so P1/P2 levels stay exactly as they were.
  if (bottom !== undefined) data.bottom = bottom;
  if (key !== undefined) data.key = key;
  if (door !== undefined) data.door = door;
  return data;
}

/** A floor with a pit: solid floor from 0 to `from`, nothing from `from` to `to`, solid again to the right edge. */
export function pitFloor(from, to, width = 3200, height = 1800) {
  return [rect('floorL', 0, FLOOR_Y, from, height - FLOOR_Y), rect('floorR', to, FLOOR_Y, width - to, height - FLOOR_Y)];
}

export function makeWorld(options) {
  return createWorld(parseLevel(makeLevel(options)));
}

export function ch(world, id) {
  const found = world.chars.find((c) => c.id === id);
  assert.ok(found, `character ${id} not found`);
  return found;
}
export function bx(world, id) {
  const found = world.boxes.find((b) => b.id === id);
  assert.ok(found, `box ${id} not found`);
  return found;
}
export function pf(world, id) {
  const found = world.platforms.find((p) => p.id === id);
  assert.ok(found, `platform ${id} not found`);
  return found;
}
export function plate(world, id) {
  const found = world.plates.find((p) => p.id === id);
  assert.ok(found, `plate ${id} not found`);
  return found;
}

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The physics must NEVER let solid things overlap, leave the world, or use fractions. */
export function assertSane(world, label = '') {
  const bodies = [...world.chars, ...world.boxes];
  const fixed = [...world.level.solids, ...world.platforms];
  const where = `${label} tick ${world.tick}`;
  for (const b of [...bodies, ...world.platforms]) {
    assert.ok(Number.isInteger(b.x) && Number.isInteger(b.y), `${where}: ${b.id} has a non-integer position (${b.x}, ${b.y})`);
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= world.level.width && b.y + b.h <= world.level.height, `${where}: ${b.id} left the world (${b.x}, ${b.y})`);
  }
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      assert.ok(!hit(bodies[i], bodies[j]), `${where}: ${bodies[i].id} overlaps ${bodies[j].id} ${JSON.stringify([bodies[i], bodies[j]])}`);
    }
    for (const f of fixed) assert.ok(!hit(bodies[i], f), `${where}: ${bodies[i].id} overlaps ${f.id} ${JSON.stringify([bodies[i], f])}`);
  }
  for (const p of world.platforms) {
    for (const s of world.level.solids) assert.ok(!hit(p, s), `${where}: platform ${p.id} overlaps ${s.id}`);
  }
  // P3: a body is either in play or out, never both, and every id appears once.
  if (Array.isArray(world.out)) {
    const ids = [...bodies.map((b) => b.id), ...world.out.map((o) => o.id)];
    assert.equal(new Set(ids).size, ids.length, `${where}: an id appears twice in chars/boxes/out ${JSON.stringify(ids)}`);
    for (const o of world.out) assert.ok(Number.isInteger(o.back), `${where}: out entry ${o.id} has no integer back`);
  }
  if (world.key && world.key.carrier !== null) {
    assert.ok(world.chars.some((c) => c.id === world.key.carrier), `${where}: key carrier ${world.key.carrier} is not in play`);
  }
}

/** Step `ticks` times. `inputs` is an object, or a function (tickIndex) => object. Checks sanity every tick. */
export function run(world, ticks, inputs = {}) {
  for (let i = 0; i < ticks; i++) {
    step(world, typeof inputs === 'function' ? inputs(i) : inputs);
    assertSane(world, `run step ${i}:`);
  }
  return world;
}

/** Small seeded random generator, so every random test can be replayed. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pre-generate random held keys. Each character changes keys every 5 to 40 ticks. */
export function randomInputs(seed, ids, ticks) {
  const random = prng(seed);
  const held = {};
  const left = {};
  const frames = [];
  for (let t = 0; t < ticks; t++) {
    const frame = {};
    for (const id of ids) {
      if (!left[id]) {
        const dir = Math.floor(random() * 5); // 0 stand, 1-2 left, 3-4 right
        held[id] = { left: dir === 1 || dir === 2, right: dir >= 3, jump: random() < 0.35 };
        left[id] = 5 + Math.floor(random() * 36);
      }
      left[id] -= 1;
      frame[id] = held[id];
    }
    frames.push(frame);
  }
  return frames;
}

export function seedCount(fallback) {
  const asked = Number(process.env.FUZZ_SEEDS);
  return Number.isInteger(asked) && asked > 0 ? asked : fallback;
}

/** Flip a level left-to-right. Physics must give a mirrored result for mirrored inputs. */
export function mirrorLevel(data) {
  const flip = (r) => ({ ...r, x: data.width - r.x - r.w });
  return {
    ...data,
    spawns: data.spawns.map((s) => ({ ...s, x: data.width - s.x - CHAR_W })),
    solids: data.solids.map(flip),
    boxes: data.boxes.map(flip),
    plates: data.plates.map(flip),
    platforms: data.platforms.map((p) => ({
      ...p,
      from: { x: data.width - p.from.x - p.w, y: p.from.y },
      to: { x: data.width - p.to.x - p.w, y: p.to.y },
    })),
    ...(data.key ? { key: flip(data.key) } : {}),
    ...(data.door ? { door: flip(data.door) } : {}),
  };
}
export function mirrorFrame(frame) {
  return Object.fromEntries(Object.entries(frame).map(([id, i]) => [id, { left: i.right, right: i.left, jump: i.jump }]));
}

/** Run a world and its mirror image side by side and compare every tick. */
export function assertMirrors(data, frames, label) {
  const a = createWorld(parseLevel(data));
  const b = createWorld(parseLevel(mirrorLevel(data)));
  frames.forEach((frame, t) => {
    step(a, frame);
    step(b, mirrorFrame(frame));
    assertSane(a, `${label} original:`);
    assertSane(b, `${label} mirrored:`);
    for (const key of ['chars', 'boxes', 'platforms']) {
      a[key].forEach((body, i) => {
        const other = b[key][i];
        assert.deepEqual(
          { id: other.id, x: other.x, y: other.y },
          { id: body.id, x: data.width - body.x - body.w, y: body.y },
          `${label}: left/right mismatch for ${body.id} at tick ${t + 1}`,
        );
      });
    }
  });
}
