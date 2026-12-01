// LOCKED. T03: gravity and landing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAVITY, MAX_FALL } from '../../src/shared/constants.js';
import { snapshot } from '../../src/shared/sim.js';
import { makeWorld, makeLevel, ch, bx, box, rect, run, GROUND, FLOOR_Y } from './helpers.js';

const fallen = (ticks) => {
  let speed = 0;
  let distance = 0;
  for (let i = 0; i < ticks; i++) {
    speed = Math.min(speed + GRAVITY, MAX_FALL);
    distance += speed;
  }
  return distance;
};

test('each step adds one tick', () => {
  const world = makeWorld();
  run(world, 7);
  assert.equal(world.tick, 7);
});

test('a falling character speeds up by GRAVITY each tick', () => {
  const world = makeWorld({ chars: [[100, 100]] });
  for (const ticks of [1, 2, 3, 10, 20]) {
    const fresh = makeWorld({ chars: [[100, 100]] });
    run(fresh, ticks);
    assert.equal(ch(fresh, 'c1').y, 100 + fallen(ticks), `after ${ticks} ticks`);
  }
  run(world, 1);
  assert.equal(ch(world, 'c1').grounded, false);
});

test('fall speed stops growing at MAX_FALL', () => {
  const world = makeWorld({ height: 9000, floor: false, chars: [[100, 0]] });
  run(world, 60);
  assert.equal(ch(world, 'c1').y, fallen(60));
});

test('a fall ends exactly on the floor', () => {
  for (const start of [100, 101, 137, 1599]) {
    const world = makeWorld({ chars: [[100, start]] });
    run(world, 200);
    assert.equal(ch(world, 'c1').y, GROUND, `from ${start}`);
    assert.equal(ch(world, 'c1').vy, 0);
    assert.equal(ch(world, 'c1').grounded, true);
  }
});

test('boxes fall and land too', () => {
  const world = makeWorld({ chars: [[100, GROUND]], boxes: [box('h', 900, 200, 2, 200, 120)] });
  run(world, 200);
  assert.equal(bx(world, 'h').y, FLOOR_Y - 120);
});

test('a ledge holds a character with only 1 unit of overlap', () => {
  const world = makeWorld({ solids: [rect('ledge', 500, 1000, 200, 40)], chars: [[401, 900]] });
  run(world, 60);
  assert.equal(ch(world, 'c1').y, 900);
});

test('touching only a corner of a ledge does not hold', () => {
  const world = makeWorld({ solids: [rect('ledge', 500, 1000, 200, 40)], chars: [[400, 900]] });
  run(world, 200);
  assert.equal(ch(world, 'c1').y, GROUND);
});

test('the bottom of the world works as ground', () => {
  const world = makeWorld({ floor: false, chars: [[100, 100]] });
  run(world, 200);
  assert.equal(ch(world, 'c1').y, 1700);
  assert.equal(ch(world, 'c1').grounded, true);
});

test('a resting world never changes and never edits the level', () => {
  const world = makeWorld({ boxes: [box('b', 900, 1600)] });
  const levelBefore = JSON.stringify(world.level);
  run(world, 5);
  const first = { ...snapshot(world), tick: 0 };
  run(world, 300);
  assert.deepEqual({ ...snapshot(world), tick: 0 }, first);
  assert.equal(JSON.stringify(world.level), levelBefore);
  assert.ok(makeLevel());
});
