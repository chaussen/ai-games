// LOCKED. T16: forgiving jump timing (jump buffer and coyote time).
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_SPEED } from '../../src/shared/constants.js';
import { makeWorld, ch, rect, run, R, J, RJ, GROUND } from './helpers.js';

const APEX = (JUMP_SPEED * (JUMP_SPEED + 1)) / 2;

/** inputsAt(tickNumber) with tick numbers starting at 1. Returns y after each tick, index = tick number. */
function trace(world, ticks, inputsAt) {
  const ys = [ch(world, 'c1').y];
  for (let t = 1; t <= ticks; t++) {
    run(world, 1, inputsAt(t));
    ys.push(ch(world, 'c1').y);
  }
  return ys;
}

// From 100 above the floor: lands during tick 14, first grounded jump is tick 15.
const lowDrop = () => makeWorld({ chars: [[100, GROUND - 100]] });

test('a press 3 ticks early jumps as soon as you land', () => {
  const ys = trace(lowDrop(), 15, (t) => (t === 12 ? { c1: J } : {}));
  assert.equal(ys[14], GROUND);
  assert.equal(ys[15], GROUND - JUMP_SPEED);
});

test('an early press that is held still gives only one jump', () => {
  const ys = trace(lowDrop(), 200, (t) => (t >= 12 ? { c1: J } : {}));
  assert.equal(Math.min(...ys.slice(15)), GROUND - APEX);
  assert.equal(ys.slice(60).every((y) => y === GROUND), true);
});

test('a press 12 ticks early is forgotten', () => {
  // From 400 above: lands during tick 28.
  const ys = trace(makeWorld({ chars: [[100, GROUND - 400]] }), 80, (t) => (t === 17 ? { c1: J } : {}));
  assert.equal(ys.slice(28).every((y) => y === GROUND), true);
});

// Walk off a ledge: after tick 10 the character no longer overlaps it.
const cliff = () => makeWorld({ solids: [rect('cliff', 0, 1200, 600, 500)], chars: [[500, 1100]] });
const walkOff = (pressTicks) => (t) => ({ c1: pressTicks.includes(t) ? RJ : R });

test('a press just after leaving a ledge still jumps', () => {
  const ys = trace(cliff(), 13, walkOff([13]));
  assert.equal(ys[12], 1103);
  assert.equal(ys[13], 1103 - JUMP_SPEED);
});

test('a press long after leaving a ledge does nothing', () => {
  const ys = trace(cliff(), 30, walkOff([22]));
  for (let t = 12; t <= 30; t++) assert.ok(ys[t] >= ys[t - 1], `went up at tick ${t}`);
});

test('the ledge forgiveness gives only one jump', () => {
  const ys = trace(cliff(), 17, walkOff([13, 15]));
  assert.equal(ys[15], 1103 - JUMP_SPEED - (JUMP_SPEED - 1) - (JUMP_SPEED - 2));
});

test('forgiveness never gives a double jump after a normal jump', () => {
  const ys = trace(makeWorld(), 70, (t) => (t === 1 || t === 3 ? { c1: J } : {}));
  assert.equal(Math.min(...ys), GROUND - APEX);
  assert.equal(ys.slice(35).every((y) => y === GROUND), true);
});

test('a short tap still works from the ground', () => {
  const world = makeWorld();
  run(world, 1, { c1: J });
  assert.equal(ch(world, 'c1').y, GROUND - JUMP_SPEED);
});
