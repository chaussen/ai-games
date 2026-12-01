// LOCKED. T09: whatever rests on a moving thing moves with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALK_SPEED } from '../../src/shared/constants.js';
import { makeWorld, makeLevel, ch, bx, box, rect, run, R, L, GROUND, assertMirrors, randomInputs, seedCount } from './helpers.js';

const UP1 = GROUND - 100;
const UP2 = GROUND - 200;

test('a rider moves with the character below', () => {
  const world = makeWorld({ chars: [[500, GROUND], [500, UP1]] });
  run(world, 20, { c1: R });
  assert.equal(ch(world, 'c1').x, 500 + 20 * WALK_SPEED);
  assert.equal(ch(world, 'c2').x, 500 + 20 * WALK_SPEED);
  assert.equal(ch(world, 'c2').y, UP1);
});

test('a three-high stack moves together, whatever the id order', () => {
  for (const chars of [[[500, GROUND], [500, UP1], [500, UP2]], [[500, UP2], [500, UP1], [500, GROUND]]]) {
    const world = makeWorld({ chars });
    const bottom = world.chars.find((c) => c.y === GROUND).id;
    run(world, 20, { [bottom]: L });
    for (const c of world.chars) assert.equal(c.x, 500 - 20 * WALK_SPEED, c.id);
  }
});

test('a rider walking the same way moves twice as far', () => {
  for (const chars of [[[500, GROUND], [500, UP1]], [[500, UP1], [500, GROUND]]]) {
    const world = makeWorld({ chars });
    run(world, 5, { c1: R, c2: R });
    const [low, high] = [...world.chars].sort((a, b) => b.y - a.y);
    assert.equal(low.x, 500 + 5 * WALK_SPEED);
    assert.equal(high.x, 500 + 10 * WALK_SPEED);
  }
});

test('a rider walking the other way stays over the same spot', () => {
  const world = makeWorld({ chars: [[500, GROUND], [500, UP1]] });
  run(world, 5, { c1: R, c2: L });
  assert.equal(ch(world, 'c1').x, 500 + 5 * WALK_SPEED);
  assert.equal(ch(world, 'c2').x, 500);
});

test('a wall holds the rider back while the carrier walks on', () => {
  const world = makeWorld({ solids: [rect('bar', 800, 1500, 100, 100)], chars: [[500, GROUND], [500, UP1]] });
  run(world, 25, { c1: R });
  assert.equal(ch(world, 'c1').x, 750);
  assert.equal(ch(world, 'c2').x, 700);
  run(world, 60, { c1: R });
  assert.equal(ch(world, 'c2').x, 700);
  assert.equal(ch(world, 'c2').y, GROUND);
});

test('when a rider is held back, everyone above stays with that rider', () => {
  const world = makeWorld({ solids: [rect('bar', 800, 1500, 100, 100)], chars: [[500, GROUND], [500, UP1], [500, UP2]] });
  run(world, 25, { c1: R });
  assert.equal(ch(world, 'c2').x, 700);
  assert.equal(ch(world, 'c3').x, 700);
});

test('two touching riders on one head both come along, in either id order', () => {
  for (const [back, front] of [[450, 550], [550, 450]]) {
    for (const walk of [R, L]) {
      const world = makeWorld({ chars: [[500, GROUND], [back, UP1], [front, UP1]] });
      run(world, 20, { c1: walk });
      const moved = (walk === R ? 20 : -20) * WALK_SPEED;
      assert.deepEqual([ch(world, 'c2').x, ch(world, 'c3').x], [back + moved, front + moved]);
    }
  }
});

test('a box on your head comes with you', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('hat', 500, UP1)] });
  run(world, 20, { c1: R });
  assert.equal(bx(world, 'hat').x, 500 + 20 * WALK_SPEED);
});

test('a rider across two bodies follows the one it overlaps most', () => {
  const chars = [[500, GROUND], [600, GROUND], [570, UP1]];
  const follows = makeWorld({ chars });
  run(follows, 3, { c2: R });
  assert.equal(ch(follows, 'c3').x, 570 + 3 * WALK_SPEED);
  const stays = makeWorld({ chars });
  run(stays, 3, { c1: L });
  assert.equal(ch(stays, 'c3').x, 570);
});

test('a rider mostly (or half) on solid ground is not carried', () => {
  for (const riderX of [570, 550]) {
    const world = makeWorld({ solids: [rect('step', 600, 1600, 200, 100)], chars: [[500, GROUND], [riderX, UP1]] });
    run(world, 3, { c1: L });
    assert.equal(ch(world, 'c2').x, riderX);
  }
});

test('carrying is the same left and right (random mirrored play)', () => {
  const data = makeLevel({ chars: [[700, GROUND], [700, UP1], [1100, GROUND]], solids: [rect('bar', 1500, 1500, 100, 100)], boxes: [box('b', 1100, UP1)] });
  for (let seed = 1; seed <= seedCount(6); seed++) assertMirrors(data, randomInputs(seed, ['c1', 'c2', 'c3'], 500).map((f) => ({ c1: { ...f.c1, jump: false }, c2: { ...f.c2, jump: false }, c3: { ...f.c3, jump: false } })), `seed ${seed}`);
});
