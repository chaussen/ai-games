// LOCKED. T08: characters and boxes are solid to each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot } from '../../src/shared/sim.js';
import { makeWorld, ch, bx, box, rect, run, R, L, RJ, GROUND, randomInputs, seedCount } from './helpers.js';

test('a falling character lands on a character', () => {
  const world = makeWorld({ chars: [[500, GROUND], [530, 900]] });
  run(world, 200);
  assert.equal(ch(world, 'c2').y, GROUND - 100);
  assert.equal(ch(world, 'c2').grounded, true);
  assert.equal(ch(world, 'c1').y, GROUND);
});

test('it also works when the upper one has the lower id', () => {
  const world = makeWorld({ chars: [[530, 900], [500, GROUND]] });
  run(world, 200);
  assert.equal(ch(world, 'c1').y, GROUND - 100);
});

test('characters stand on boxes and boxes land on characters', () => {
  const world = makeWorld({ chars: [[500, 900], [1500, GROUND]], boxes: [box('under', 500, 1600), box('over', 1500, 900)] });
  run(world, 200);
  assert.equal(ch(world, 'c1').y, 1500);
  assert.equal(bx(world, 'over').y, 1500);
});

test('a tall mixed stack stays perfectly still', () => {
  const world = makeWorld({ chars: [[500, GROUND], [540, 1300], [510, 700]], boxes: [box('top', 520, 400)] });
  run(world, 300);
  const settled = { ...snapshot(world), tick: 0 };
  run(world, 300);
  assert.deepEqual({ ...snapshot(world), tick: 0 }, settled);
});

test('a one unit edge of a box is enough to stand on', () => {
  const world = makeWorld({ chars: [[599, 1000]], boxes: [box('b', 500, 1600)] });
  run(world, 200);
  assert.equal(ch(world, 'c1').y, 1500);
});

test('one character cannot move a heavy box', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('h', 700, 1580, 2, 200, 120)] });
  run(world, 100, { c1: R });
  assert.equal(ch(world, 'c1').x, 600);
  assert.equal(bx(world, 'h').x, 700);
});

test('two characters walking into each other both stop', () => {
  const world = makeWorld({ chars: [[500, GROUND], [800, GROUND]] });
  run(world, 100, { c1: R, c2: L });
  assert.equal(ch(world, 'c1').x + 100, ch(world, 'c2').x);
  const meeting = ch(world, 'c1').x;
  run(world, 50, { c1: R, c2: L });
  assert.equal(ch(world, 'c1').x, meeting);
});

test('a heavy box can be climbed by jumping', () => {
  const world = makeWorld({ chars: [[350, GROUND]], boxes: [box('h', 500, 1600, 2)] });
  run(world, 1, { c1: RJ });
  run(world, 18, { c1: R });
  run(world, 40);
  assert.equal(ch(world, 'c1').y, 1500);
});

test('standing on a friend lets you jump onto a higher ledge', () => {
  const world = makeWorld({ solids: [rect('ledge', 600, 1500, 600, 200)], chars: [[500, GROUND], [500, GROUND - 100]] });
  run(world, 1, { c2: RJ });
  run(world, 45, { c2: R });
  assert.equal(ch(world, 'c2').y, 1400);
  assert.ok(ch(world, 'c2').x >= 600);
});

test('random play never makes anything overlap', () => {
  for (let seed = 1; seed <= seedCount(8); seed++) {
    const world = makeWorld({
      width: 1600, solids: [rect('s', 700, 1550, 200, 40)],
      chars: [[100, GROUND], [300, GROUND], [500, GROUND]],
      boxes: [box('b', 1000, 1600), box('h', 1200, 1580, 2, 200, 120)],
    });
    const frames = randomInputs(seed, ['c1', 'c2', 'c3'], 900);
    run(world, frames.length, (i) => frames[i]);
  }
});
