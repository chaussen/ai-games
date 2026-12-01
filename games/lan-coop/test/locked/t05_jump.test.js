// LOCKED. T05: jumping.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_SPEED } from '../../src/shared/constants.js';
import { step } from '../../src/shared/sim.js';
import { makeWorld, makeLevel, ch, rect, run, J, RJ, R, GROUND, assertMirrors, randomInputs, seedCount } from './helpers.js';

const APEX = (JUMP_SPEED * (JUMP_SPEED + 1)) / 2;
const AIR_TICKS = 2 * JUMP_SPEED + 1;

/** Run and record y after every tick. */
function trace(world, ticks, inputs) {
  const ys = [];
  for (let i = 0; i < ticks; i++) {
    run(world, 1, typeof inputs === 'function' ? inputs(i) : inputs);
    ys.push(ch(world, 'c1').y);
  }
  return ys;
}
const takeoffs = (ys) => ys.filter((y, i) => y < GROUND && (i === 0 ? true : ys[i - 1] === GROUND)).length;

test('a jump starts at once, reaches the exact height and lands exactly', () => {
  const world = makeWorld();
  const ys = trace(world, AIR_TICKS, (i) => (i === 0 ? { c1: J } : {}));
  assert.equal(ys[0], GROUND - JUMP_SPEED);
  assert.equal(Math.min(...ys), GROUND - APEX);
  assert.equal(ys.at(-1), GROUND);
  assert.equal(ys.at(-2) < GROUND, true);
  assert.equal(ch(world, 'c1').grounded, true);
});

test('the jump works on the very first tick of a new world', () => {
  const world = makeWorld();
  step(world, { c1: J });
  assert.equal(ch(world, 'c1').y, GROUND - JUMP_SPEED);
});

test('holding jump gives only one jump', () => {
  const ys = trace(makeWorld(), 300, { c1: J });
  assert.equal(takeoffs(ys), 1);
});

test('release and press again gives a second jump', () => {
  const ys = trace(makeWorld(), 200, (i) => (i < 5 || (i >= 100 && i < 105) ? { c1: J } : {}));
  assert.equal(takeoffs(ys), 2);
});

test('pressing again high in the air does nothing', () => {
  const ys = trace(makeWorld(), 120, (i) => (i === 0 || i === 8 ? { c1: J } : {}));
  assert.equal(Math.min(...ys), GROUND - APEX);
  assert.equal(takeoffs(ys), 1);
});

test('a falling character cannot jump', () => {
  const world = makeWorld({ chars: [[100, 200]] });
  run(world, 12);
  const before = ch(world, 'c1').y;
  run(world, 1, { c1: J });
  assert.ok(ch(world, 'c1').y > before);
});

test('a low ceiling cuts the jump short', () => {
  const world = makeWorld({ solids: [rect('roof', 0, 1500, 600, 60)] });
  const ys = trace(world, 60, (i) => (i === 0 ? { c1: J } : {}));
  assert.equal(Math.min(...ys), 1560);
  assert.equal(ys.at(-1), GROUND);
});

test('walk plus jump gets onto a step one character high', () => {
  const world = makeWorld({ solids: [rect('step', 400, 1600, 600, 100)], chars: [[250, GROUND]] });
  run(world, 1, { c1: RJ });
  run(world, 40, { c1: R });
  assert.equal(ch(world, 'c1').y, 1500);
  assert.ok(ch(world, 'c1').x > 400);
});

test('one character alone cannot get onto a ledge two characters high', () => {
  const world = makeWorld({ solids: [rect('ledge', 800, 1500, 600, 200)], chars: [[400, GROUND]] });
  let highest = GROUND;
  for (let i = 0; i < 600; i++) {
    run(world, 1, { c1: { right: true, jump: i % 50 < 3 } });
    highest = Math.min(highest, ch(world, 'c1').y);
  }
  assert.ok(highest > 1400);
  assert.equal(ch(world, 'c1').x, 700);
});

test('jumping is the same left and right (random mirrored play)', () => {
  const data = makeLevel({ chars: [[700, GROUND]], solids: [rect('w1', 200, 1600, 150, 100), rect('roof', 1100, 1440, 300, 60)] });
  for (let seed = 1; seed <= seedCount(6); seed++) assertMirrors(data, randomInputs(seed, ['c1'], 500), `seed ${seed}`);
});
