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

test('a fallen character comes back at the top of its own column on the very next tick', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]] })));
  untilOut(world, 'c1', { c1: R });
  const column = world.out[0].x;
  assert.equal(has(world.chars, 'c1'), false, 'out on the tick it fell');
  run(world, 1, {});
  const c1 = find(world.chars, 'c1');
  assert.ok(c1, 'back on the next tick');
  assert.equal(c1.x, column, 'the same column it fell down');
  assert.ok(c1.y < 20, 'at the top of the world, still falling');
  assert.ok(c1.vy > 0, 'still falling');
  assert.deepEqual(world.out, []);
  assert.deepEqual(world.chars.map((c) => c.id), ['c1', 'c2'], 'chars stay sorted');
});

test('a lost box comes back to its starting place after BOX_RETURN_TICKS', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1100, GROUND], [100, GROUND]], boxes: [box('b0', 2000, 1600), box('b', 1250, 1600)] })));
  untilOut(world, 'b', (t) => (world.chars[0].x < 1350 ? { c1: R } : {}));
  run(world, BOX_RETURN_TICKS + 1, {});
  const b = find(world.boxes, 'b');
  assert.ok(b, 'back on time');
  assert.deepEqual([b.x, b.y, b.vy], [1250, 1600, 0]);
  assert.deepEqual(world.boxes.map((x) => x.id), ['b0', 'b'], 'boxes stay in level order');
});

test('the top of the column is taken: the character waits there until it is clear', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1300, GROUND], [100, GROUND]], boxes: [box('b', 2400, 1600)] })));
  untilOut(world, 'c1', { c1: R });
  const column = world.out[0].x;
  // Setup only: park the box on the top of c1's column.
  Object.assign(find(world.boxes, 'b'), { x: column, y: 0 });
  run(world, 5, {});
  assert.equal(has(world.chars, 'c1'), false, 'the box is in the way, so it waits');
  assert.equal(world.out[0].x, column, 'it waits in its own column');
  Object.assign(find(world.boxes, 'b'), { x: 2400, y: 1600 });
  run(world, 1, {});
  const c1 = find(world.chars, 'c1');
  assert.ok(c1, 'back as soon as the top is clear');
  assert.equal(c1.x, column);
  assert.ok(c1.y < 20, 'at the top of its own column');
});

test('a lost box waits while its place is taken', () => {
  const world = createWorld(parseLevel(pitLevel({ chars: [[1100, GROUND], [100, GROUND]], boxes: [box('b', 1250, 1600)] })));
  untilOut(world, 'b', (t) => (world.chars[0].x < 1350 ? { c1: R } : {}));
  // Setup only: c1 steps aside and c2 stands on the box's place before the box can come back.
  Object.assign(find(world.chars, 'c1'), { x: 2400, y: 1600 });
  Object.assign(find(world.chars, 'c2'), { x: 1250, y: 1600 });
  run(world, 5, {});
  assert.equal(has(world.boxes, 'b'), false, 'the place is taken, so the box waits');
  Object.assign(find(world.chars, 'c2'), { x: 100, y: 1600 });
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
