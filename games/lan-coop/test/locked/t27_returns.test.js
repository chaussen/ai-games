// LOCKED. T27: coming back after a fall. SPEC §14.2, §14.4, §6.1 step 1b.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FALL_RETURN_TICKS, BOX_RETURN_TICKS } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot, addCharacter, removeCharacter, resetWorld, allCharIds } from '../../src/shared/sim.js';
import { makeLevel, run, assertMirrors, randomInputs, seedCount, pitFloor, rect, box, R, L, GROUND } from './helpers.js';

const pitLevel = (extra = {}) => makeLevel({ floor: false, solids: pitFloor(1400, 1700), bottom: 'open', ...extra });
const has = (list, id) => list.some((b) => b.id === id);
const find = (list, id) => list.find((b) => b.id === id);

/** Run until `id` is out; returns the tick it fell. */
function untilOut(world, id, inputs, limit = 200) {
  for (let t = 0; t < limit; t++) {
    if (world.out.some((o) => o.id === id)) return world.tick;
    run(world, 1, inputs);
  }
  assert.fail(`${id} never fell`);
}

test('a fallen character comes back at its own spawn exactly FALL_RETURN_TICKS later', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  const fell = untilOut(world, 'c1', { c1: R });
  run(world, fell + FALL_RETURN_TICKS - 1 - world.tick, {});
  assert.equal(has(world.chars, 'c1'), false, 'still out one tick early');
  run(world, 1, {});
  const c1 = find(world.chars, 'c1');
  assert.ok(c1, 'back on time');
  assert.deepEqual([c1.x, c1.y, c1.vy], [1300, GROUND, 0]);
  assert.deepEqual(world.out, []);
  assert.deepEqual(world.chars.map((c) => c.id), ['c1', 'c2'], 'chars stay sorted');
});

test('a lost box comes back to its starting place after BOX_RETURN_TICKS', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1100, GROUND], [100, GROUND]], boxes: [box('b0', 2000, 1600), box('b', 1250, 1600)] })));
  const fell = untilOut(world, 'b', (t) => (world.chars[0].x < 1350 ? { c1: R } : {}));
  run(world, fell + BOX_RETURN_TICKS - world.tick, {});
  const b = find(world.boxes, 'b');
  assert.ok(b, 'back on time');
  assert.deepEqual([b.x, b.y, b.vy], [1250, 1600, 0]);
  assert.deepEqual(world.boxes.map((x) => x.id), ['b0', 'b'], 'boxes stay in level order');
});

test('a taken spawn: the character appears on top of whoever stands there', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [1000, GROUND]] })));
  const fell = untilOut(world, 'c1', { c1: R });
  run(world, 30, (t) => (find(world.chars, 'c2').x < 1300 ? { c2: R } : {}));
  assert.equal(find(world.chars, 'c2').x, 1300, 'c2 stands on c1\'s spawn');
  run(world, fell + FALL_RETURN_TICKS - world.tick, {});
  const c1 = find(world.chars, 'c1');
  assert.deepEqual([c1.x, c1.y], [1300, GROUND - 100]);
});

test('no free place at any spawn: the character waits, and comes back once there is room', () => {
  const data = makeLevel({
    floor: false, bottom: 'open', chars: [[1300, GROUND], [1100, GROUND]],
    solids: [...pitFloor(1400, 1700), rect('block', 1000, 0, 400, 1500)],
    boxes: [box('b1', 2000, 1600), box('b2', 2200, 1600), box('b3', 2400, 1600)],
  });
  data.maxCharacters = 2;
  data.spawns = data.spawns.slice(0, 2);
  const world = createWorld(parseLevel(data));
  const fell = untilOut(world, 'c1', { c1: R });
  // Setup only: fill the four places below the block (two per spawn column).
  Object.assign(find(world.chars, 'c2'), { x: 1300, y: 1600 });
  Object.assign(world.boxes[0], { x: 1300, y: 1500 });
  Object.assign(world.boxes[1], { x: 1100, y: 1600 });
  Object.assign(world.boxes[2], { x: 1100, y: 1500 });
  run(world, fell + FALL_RETURN_TICKS + 10 - world.tick, {});
  assert.equal(has(world.chars, 'c1'), false, 'no room: still out after its time');
  assert.equal(world.out[0].id, 'c1');
  Object.assign(world.boxes[2], { x: 2400, y: 1600 });
  run(world, 1, {});
  assert.deepEqual([find(world.chars, 'c1').x, find(world.chars, 'c1').y], [1100, 1500], 'the first free place, own spawn first');
});

test('a lost box waits while its place is taken', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1100, GROUND], [100, GROUND]], boxes: [box('b', 1250, 1600)] })));
  const fell = untilOut(world, 'b', (t) => (world.chars[0].x < 1350 ? { c1: R } : {}));
  run(world, 30, (t) => (find(world.chars, 'c1').x > 1250 ? { c1: L } : {}));
  assert.equal(find(world.chars, 'c1').x, 1250, 'c1 stands on the box\'s place');
  run(world, fell + BOX_RETURN_TICKS + 20 - world.tick, {});
  assert.equal(has(world.boxes, 'b'), false);
  run(world, 10, { c1: L });
  assert.equal(has(world.boxes, 'b'), false, 'c1 now only touches the place');
  run(world, 1, {});
  assert.deepEqual([find(world.boxes, 'b').x, find(world.boxes, 'b').y], [1250, 1600], 'back the tick after its place is clear');
});

test('ids: an out character still exists for addCharacter and allCharIds', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  untilOut(world, 'c1', { c1: R });
  assert.deepEqual(allCharIds(world), ['c1', 'c2']);
  assert.throws(() => addCharacter(world, 'c1'));
  assert.equal(addCharacter(world, 'c3').id, 'c3');
  assert.deepEqual(allCharIds(world), ['c1', 'c2', 'c3']);
});

test('ids: removeCharacter takes an out character away for good', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  untilOut(world, 'c1', { c1: R });
  assert.equal(removeCharacter(world, 'c1'), true);
  assert.deepEqual(world.out, []);
  assert.equal(removeCharacter(world, 'c1'), false);
  run(world, FALL_RETURN_TICKS + 10, {});
  assert.deepEqual(allCharIds(world), ['c2']);
});

test('resetWorld brings every character back and empties out', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]], boxes: [box('b', 1000, 1600)] })));
  untilOut(world, 'c1', { c1: R });
  const fresh = resetWorld(world);
  assert.deepEqual(fresh.chars.map((c) => [c.id, c.x, c.y]), [['c1', 1300, GROUND], ['c2', 100, GROUND]]);
  assert.deepEqual(fresh.out, []);
  assert.deepEqual(snapshot(fresh).out, []);
});

test('falls and returns are mirror images', () => {
  const data = pitLevel({ chars: [[1150, GROUND], [1850, GROUND]], boxes: [box('b', 1000, 1600), box('d', 2100, 1600)] });
  for (let seed = 1; seed <= seedCount(4); seed++) assertMirrors(data, randomInputs(100 + seed, ['c1', 'c2'], 900), `seed ${seed}`);
});

test('long random play with falls and returns stays sane', () => {
  const data = pitLevel({ chars: [[1100, GROUND], [1250, GROUND], [1800, GROUND], [1950, GROUND]], boxes: [box('b', 1000, 1600), box('h', 2100, 1580, 2, 200, 120)] });
  let returns = 0;
  for (let seed = 1; seed <= seedCount(6); seed++) {
    const world = createWorld(parseLevel(data));
    const frames = randomInputs(200 + seed, ['c1', 'c2', 'c3', 'c4'], 1500);
    let outBefore = 0;
    run(world, frames.length, (t) => {
      if (world.out.length < outBefore) returns += 1;
      outBefore = world.out.length;
      return frames[t];
    });
  }
  assert.ok(returns > 0, 'the random games should include at least one return');
});
