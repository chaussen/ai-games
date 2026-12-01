// LOCKED. T10: jumping lifts whatever is on your head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_SPEED } from '../../src/shared/constants.js';
import { makeWorld, makeLevel, ch, bx, box, rect, run, R, J, GROUND, assertMirrors, randomInputs, seedCount } from './helpers.js';

const APEX = (JUMP_SPEED * (JUMP_SPEED + 1)) / 2;
const UP1 = GROUND - 100;
const UP2 = GROUND - 200;

/** Jump once with `who`, run, and return the highest point (smallest y) each body reached. */
function jumpAndTrack(world, who, ticks, each = () => {}) {
  const best = {};
  for (let i = 0; i < ticks; i++) {
    run(world, 1, i === 0 ? { [who]: J } : {});
    for (const b of [...world.chars, ...world.boxes]) best[b.id] = Math.min(best[b.id] ?? b.y, b.y);
    each(i);
  }
  return best;
}

test('a rider goes up and comes down touching the jumper the whole time', () => {
  const world = makeWorld({ chars: [[500, GROUND], [500, UP1]] });
  const best = jumpAndTrack(world, 'c1', 60, (i) => assert.equal(ch(world, 'c2').y + 100, ch(world, 'c1').y, `tick ${i + 1}`));
  assert.deepEqual(best, { c1: GROUND - APEX, c2: UP1 - APEX });
  assert.deepEqual([ch(world, 'c1').y, ch(world, 'c2').y], [GROUND, UP1]);
});

test('the same works when the rider has the lower id', () => {
  const world = makeWorld({ chars: [[500, UP1], [500, GROUND]] });
  assert.deepEqual(jumpAndTrack(world, 'c2', 60), { c1: UP1 - APEX, c2: GROUND - APEX });
});

test('a whole three-high stack is lifted', () => {
  const world = makeWorld({ chars: [[500, GROUND], [500, UP1], [500, UP2]] });
  assert.deepEqual(jumpAndTrack(world, 'c1', 60), { c1: GROUND - APEX, c2: UP1 - APEX, c3: UP2 - APEX });
});

test('boxes on your head are lifted, even heavy ones', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('h', 450, GROUND - 120, 2, 200, 120)] });
  const best = jumpAndTrack(world, 'c1', 60);
  assert.equal(best.c1, GROUND - APEX);
  assert.equal(best.h, GROUND - 120 - APEX);
  assert.equal(bx(world, 'h').y, GROUND - 120);
});

test('a rider with only 1 unit over your head is lifted', () => {
  const world = makeWorld({ chars: [[500, GROUND], [599, UP1]] });
  assert.equal(jumpAndTrack(world, 'c1', 60).c2, UP1 - APEX);
});

test('two riders side by side are both lifted', () => {
  const world = makeWorld({ chars: [[500, GROUND], [450, UP1], [550, UP1]] });
  const best = jumpAndTrack(world, 'c1', 60);
  assert.deepEqual([best.c2, best.c3], [UP1 - APEX, UP1 - APEX]);
});

test('a ceiling stops the whole stack', () => {
  const world = makeWorld({ solids: [rect('roof', 400, 1400, 300, 50)], chars: [[500, GROUND], [500, UP1]] });
  assert.deepEqual(jumpAndTrack(world, 'c1', 60), { c1: GROUND - 50, c2: 1450 });
  assert.deepEqual([ch(world, 'c1').y, ch(world, 'c2').y], [GROUND, UP1]);
});

test('if one rider hits the ceiling, nothing in that jump goes further', () => {
  const world = makeWorld({ solids: [rect('roof', 620, 1440, 100, 50)], chars: [[500, GROUND], [450, UP1], [550, UP1]] });
  const best = jumpAndTrack(world, 'c1', 60);
  assert.deepEqual(best, { c1: GROUND - 10, c2: UP1 - 10, c3: UP1 - 10 });
});

test('jumping up into someone in the air carries them along', () => {
  const world = makeWorld({ chars: [[500, GROUND], [500, 1380]] });
  jumpAndTrack(world, 'c1', 120);
  assert.deepEqual([ch(world, 'c1').y, ch(world, 'c2').y], [GROUND, UP1]);
});

test('a lift from below helps a rider reach a ledge', () => {
  const world = makeWorld({ solids: [rect('ledge', 600, 1500, 600, 200)], chars: [[500, GROUND], [500, UP1]] });
  run(world, 1, { c1: J, c2: R });
  run(world, 45, { c2: R });
  assert.equal(ch(world, 'c2').y, 1400);
  assert.ok(ch(world, 'c2').x >= 600);
  assert.equal(ch(world, 'c1').y, GROUND);
});

const data = makeLevel({
  chars: [[700, GROUND], [700, UP1], [1100, GROUND]],
  solids: [rect('bar', 1500, 1500, 100, 100), rect('roof', 300, 1300, 250, 60)],
  boxes: [box('b', 1100, UP1)],
});

test('stacks jump the same left and right (random mirrored play)', () => {
  for (let seed = 1; seed <= seedCount(8); seed++) assertMirrors(data, randomInputs(seed, ['c1', 'c2', 'c3'], 700), `seed ${seed}`);
});
