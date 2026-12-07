// LOCKED. T26: falling out of a level with an open bottom. SPEC §14.3, §6.1 step 6b.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FALL_RETURN_TICKS, BOX_RETURN_TICKS } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step, snapshot } from '../../src/shared/sim.js';
import { makeLevel, makeWorld, run, assertSane, assertMirrors, randomInputs, seedCount, pitFloor, rect, box, R, L, GROUND } from './helpers.js';

const PIT = pitFloor(1400, 1700);
const pitLevel = (extra = {}) => makeLevel({ floor: false, solids: PIT, bottom: 'open', ...extra });
const has = (list, id) => list.some((b) => b.id === id);

/** Step an open-bottom world and the same world with a ground bottom side by side. */
function twins(data, inputs, ticks) {
  const open = createWorld(parseLevel(data));
  const ground = createWorld(parseLevel({ ...data, bottom: 'ground' }));
  const log = [];
  for (let t = 0; t < ticks; t++) {
    const frame = typeof inputs === 'function' ? inputs(t) : inputs;
    step(open, frame);
    step(ground, frame);
    assertSane(open, 'open:');
    log.push({ tick: open.tick, open: snapshot(open), ground: snapshot(ground) });
  }
  return log;
}

test('ground bottom: nothing ever falls', () => {
  const world = makeWorld({ floor: false, chars: [[100, 0]], boxes: [box('b', 600, 0)] });
  run(world, 200, { c1: R });
  assert.deepEqual(world.out, []);
  assert.equal(world.chars[0].y, 1700);
  assert.equal(world.boxes[0].y, 1700);
});

test('a character walking into the pit falls out on the tick it reaches the bottom edge', () => {
  const log = twins(pitLevel({ chars: [[1250, GROUND], [100, GROUND]] }), { c1: R }, 200);
  const landed = log.find((e) => e.ground.chars.find((c) => c.id === 'c1').y === 1700);
  assert.ok(landed, 'in the ground twin c1 should reach the bottom');
  const before = log[log.indexOf(landed) - 1];
  assert.ok(has(before.open.chars, 'c1'), 'c1 is still in play the tick before');
  assert.equal(has(landed.open.chars, 'c1'), false, 'c1 is out on the tick it reaches the edge');
  const x = landed.ground.chars.find((c) => c.id === 'c1').x;
  assert.deepEqual(landed.open.out, [{ id: 'c1', kind: 'char', back: landed.tick + FALL_RETURN_TICKS, x }]);
  assert.ok(has(landed.open.chars, 'c2'), 'c2 is untouched');
});

test('a box pushed into the pit falls out and waits for BOX_RETURN_TICKS', () => {
  const log = twins(pitLevel({ chars: [[1100, GROUND], [100, GROUND]], boxes: [box('b', 1200, 1600)] }), { c1: R }, 200);
  const landed = log.find((e) => e.ground.boxes[0].y === 1700);
  assert.ok(landed);
  assert.equal(has(landed.open.boxes, 'b'), false);
  assert.deepEqual(landed.open.out[0], { id: 'b', kind: 'box', back: landed.tick + BOX_RETURN_TICKS, x: landed.ground.boxes[0].x });
});

test('the bottom edge still stops bodies during the tick: nothing ever leaves the world', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, 0], [100, GROUND]] })));
  let fell = false;
  run(world, 150, (t) => {
    fell ||= world.out.length === 1;
    return t < 15 ? { c1: R } : {};
  });
  assert.ok(fell, 'c1 fell out (run() checked every tick that nothing left the world)');
});

test('characters fall before boxes, each in list order', () => {
  const data = makeLevel({ floor: false, solids: pitFloor(1400, 2000), bottom: 'open', chars: [[100, GROUND], [300, GROUND]], boxes: [box('b1', 2200, 1600), box('b2', 2400, 1600)] });
  const world = createWorld(parseLevel(data));
  // Setup only: put all four side by side over the pit, at the same height, in a mixed order.
  const place = (body, x) => Object.assign(body, { x, y: 1500 });
  place(world.chars[0], 1400);
  place(world.boxes[1], 1500);
  place(world.chars[1], 1600);
  place(world.boxes[0], 1800);
  // D8: they are out for one tick only, so catch the tick where all four are out together.
  let out = null;
  for (let t = 0; t < 100 && out === null; t++) {
    run(world, 1, {});
    if (world.out.length === 4) out = world.out.map((o) => ({ ...o }));
  }
  assert.ok(out, 'all four fell on the same tick');
  assert.deepEqual(out.map((o) => o.id), ['c1', 'c2', 'b1', 'b2']);
  assert.equal(new Set(out.map((o) => o.back - (o.kind === 'char' ? FALL_RETURN_TICKS : BOX_RETURN_TICKS))).size, 1, 'all four fell on the same tick');
});

test('a fallen character is out for one tick, then comes back at the top of its own column', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  let column = null;
  for (let t = 0; t < 200 && column === null; t++) {
    run(world, 1, { c1: R });
    if (world.out.length) column = world.out[0].x;
  }
  assert.ok(column !== null, 'c1 fell');
  assert.equal(has(world.chars, 'c1'), false, 'out on the tick it fell');
  run(world, 1, {});
  const c1 = world.chars.find((c) => c.id === 'c1');
  assert.ok(c1, 'back on the very next tick');
  assert.equal(c1.x, column, 'the column it fell down');
  assert.ok(c1.y < 20, 'at the top, one tick of falling');
  assert.ok(c1.vy > 0, 'still falling');
});

test('a plate is released at once when the body on it falls, and its lift goes back', () => {
  const plateRect = rect('a', 1300, 1690, 100, 10);
  const platform = { id: 'lift', w: 200, h: 40, from: { x: 2400, y: 1660 }, to: { x: 2400, y: 1300 }, speed: 10, plates: ['a'] };
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [1100, GROUND]], plates: [plateRect], platforms: [platform] })));
  run(world, 30, {});
  assert.equal(world.plates[0].pressed, true);
  assert.ok(world.platforms[0].y < 1660);
  // c2 pushes c1 off the plate into the pit, then stops.
  for (let t = 0; t < 120 && has(world.chars, 'c1'); t++) {
    run(world, 1, { c2: R });
    if (!has(world.chars, 'c1')) assert.equal(world.plates[0].pressed, false, 'pressed is recomputed after the fall, in the same tick');
  }
  assert.equal(has(world.chars, 'c1'), false, 'c2 pushes c1 into the pit');
  run(world, 60, {});
  assert.equal(world.platforms[0].y, 1660, 'the lift went back down');
});

test('riders of a falling box fall too, without overlapping anything', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1100, GROUND], [1200, 1500]], boxes: [box('b', 1200, 1600)] })));
  const fallen = new Set();
  run(world, 110, (t) => {
    for (const o of world.out) fallen.add(o.id);
    return t < 30 ? { c1: R } : {};
  });
  assert.deepEqual([...fallen].sort(), ['b', 'c2'], 'c1 pushes the box, with c2 on it, into the pit');
});

test('snapshot lists who is out, the column it fell down and when it comes back', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  let shot = null;
  for (let t = 0; t < 200 && shot === null; t++) {
    run(world, 1, { c1: R });
    if (world.out.length) shot = snapshot(world);
  }
  assert.ok(shot, 'c1 fell');
  const entry = shot.out[0];
  assert.deepEqual(shot.out, [{ id: 'c1', kind: 'char', back: world.tick + FALL_RETURN_TICKS, x: entry.x }]);
  shot.out[0].back = 0;
  assert.notEqual(world.out[0].back, 0, 'the snapshot is a copy');
  run(world, 1, {});
  assert.equal(world.chars.find((c) => c.id === 'c1').x, entry.x, 'it comes back at the column it fell down');
});

test('falls are mirror images', () => {
  const data = pitLevel({ chars: [[1100, GROUND], [1900, GROUND]], boxes: [box('b', 1250, 1600), box('d', 1750, 1600)] });
  for (let seed = 1; seed <= seedCount(4); seed++) assertMirrors(data, randomInputs(seed, ['c1', 'c2'], 400), `seed ${seed}`);
});

test('random play next to a pit stays sane', () => {
  const data = pitLevel({ chars: [[1100, GROUND], [1250, GROUND], [1800, GROUND], [1950, GROUND]], boxes: [box('b', 1500, 1000)] });
  for (let seed = 1; seed <= seedCount(6); seed++) {
    const world = createWorld(parseLevel(data));
    run(world, 600, (t) => randomInputs(seed, ['c1', 'c2', 'c3', 'c4'], 600)[t]);
  }
});
