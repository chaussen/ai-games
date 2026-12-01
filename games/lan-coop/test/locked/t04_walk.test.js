// LOCKED. T04: walking against walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALK_SPEED } from '../../src/shared/constants.js';
import { makeWorld, ch, rect, run, R, L, GROUND, assertMirrors, makeLevel, randomInputs, seedCount } from './helpers.js';

test('holding right moves WALK_SPEED per tick', () => {
  const world = makeWorld({ chars: [[500, GROUND]] });
  run(world, 30, { c1: R });
  assert.equal(ch(world, 'c1').x, 500 + 30 * WALK_SPEED);
  assert.equal(ch(world, 'c1').y, GROUND);
});

test('holding left moves the other way', () => {
  const world = makeWorld({ chars: [[1500, GROUND]] });
  run(world, 30, { c1: L });
  assert.equal(ch(world, 'c1').x, 1500 - 30 * WALK_SPEED);
});

test('both directions, no input, missing id or junk values mean stand still', () => {
  for (const inputs of [{ c1: { left: true, right: true } }, {}, { zz: R }, { c1: {} }, { c1: null }, { c1: { right: 'yes', left: 1 } }]) {
    const world = makeWorld({ chars: [[500, GROUND]] });
    run(world, 10, inputs);
    assert.equal(ch(world, 'c1').x, 500, JSON.stringify(inputs));
  }
});

test('step also works with no inputs argument', async () => {
  const { step } = await import('../../src/shared/sim.js');
  const world = makeWorld();
  step(world);
  assert.equal(world.tick, 1);
});

test('a wall stops the character exactly flush, even between speed steps', () => {
  const wall = rect('wall', 703, 1400, 100, 300);
  const world = makeWorld({ solids: [wall], chars: [[500, GROUND]] });
  run(world, 60, { c1: R });
  assert.equal(ch(world, 'c1').x, 603);
  run(world, 5, { c1: L });
  assert.equal(ch(world, 'c1').x, 603 - 5 * WALK_SPEED);
});

test('the world edges are walls', () => {
  const world = makeWorld({ chars: [[35, GROUND]] });
  run(world, 60, { c1: L });
  assert.equal(ch(world, 'c1').x, 0);
  run(world, 600, { c1: R });
  assert.equal(ch(world, 'c1').x, 3200 - 100);
});

test('there is no automatic step up', () => {
  const world = makeWorld({ solids: [rect('step', 700, 1650, 300, 50)], chars: [[500, GROUND]] });
  run(world, 60, { c1: R });
  assert.equal(ch(world, 'c1').x, 600);
  assert.equal(ch(world, 'c1').y, GROUND);
});

test('a tunnel exactly as tall as a character can be walked through', () => {
  const world = makeWorld({ solids: [rect('roof', 700, 1500, 400, 100)], chars: [[500, GROUND]] });
  run(world, 90, { c1: R });
  assert.equal(ch(world, 'c1').x, 500 + 90 * WALK_SPEED);
});

test('walking off a ledge leads to a fall', () => {
  const world = makeWorld({ solids: [rect('ledge', 0, 1200, 600, 500)], chars: [[400, 1100]] });
  run(world, 90, { c1: R });
  assert.equal(ch(world, 'c1').y, GROUND);
});

test('walking is the same left and right (random mirrored play)', () => {
  const data = makeLevel({ chars: [[700, GROUND]], solids: [rect('w1', 200, 1500, 100, 200), rect('w2', 1900, 1650, 155, 50)] });
  for (let seed = 1; seed <= seedCount(6); seed++) assertMirrors(data, randomInputs(seed, ['c1'], 400).map((f) => ({ c1: { ...f.c1, jump: false } })), `seed ${seed}`);
});
