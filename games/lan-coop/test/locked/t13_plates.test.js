// LOCKED. T13: floor plates (design rule P-5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, plate, box, rect, run, R, J, GROUND } from './helpers.js';

const PLATE = rect('a', 700, 1690, 120, 10);
const pressed = (world, id = 'a') => plate(world, id).pressed;

test('a plate is pressed by any overlap, but not by touching its edge', () => {
  const world = makeWorld({ chars: [[500, GROUND]], plates: [PLATE] });
  run(world, 10, { c1: R });
  assert.equal(ch(world, 'c1').x, 600);
  assert.equal(pressed(world), false);
  run(world, 1, { c1: R });
  assert.equal(pressed(world), true);
});

test('a plate is not solid and releases when you walk off', () => {
  const world = makeWorld({ chars: [[500, GROUND]], plates: [PLATE] });
  run(world, 31, { c1: R });
  assert.equal(pressed(world), true);
  assert.equal(ch(world, 'c1').y, GROUND);
  run(world, 1, { c1: R });
  assert.equal(ch(world, 'c1').x, 820);
  assert.equal(pressed(world), false);
});

test('something already on a plate presses it from the start', () => {
  assert.equal(pressed(makeWorld({ chars: [[700, GROUND]], plates: [PLATE] })), true);
});

test('jumping off releases the plate, landing presses it again', () => {
  const world = makeWorld({ chars: [[700, GROUND]], plates: [PLATE] });
  run(world, 1, { c1: J });
  assert.equal(pressed(world), false);
  run(world, 60);
  assert.equal(pressed(world), true);
});

test('boxes press plates, light and heavy, when they land', () => {
  for (const item of [box('b', 700, 1000), box('h', 650, 1000, 2, 200, 120)]) {
    const world = makeWorld({ plates: [PLATE], boxes: [item] });
    assert.equal(pressed(world), false);
    run(world, 100);
    assert.equal(pressed(world), true);
  }
});

test('pushing a box onto a plate presses it and it stays pressed', () => {
  const world = makeWorld({ chars: [[300, GROUND]], plates: [PLATE], boxes: [box('b', 500, 1600)] });
  run(world, 25, { c1: R });
  run(world, 60);
  assert.equal(pressed(world), true);
});

test('a plate stays pressed while anything is still on it', () => {
  const world = makeWorld({ chars: [[720, GROUND]], plates: [rect('a', 700, 1690, 300, 10)], boxes: [box('b', 880, 1600)] });
  run(world, 20, { c1: { left: true } });
  assert.ok(ch(world, 'c1').x + 100 <= 700);
  assert.equal(pressed(world), true);
});

test('plates work independently', () => {
  const world = makeWorld({ chars: [[700, GROUND]], plates: [PLATE, rect('z', 2000, 1690, 120, 10)] });
  run(world, 3);
  assert.deepEqual([pressed(world), pressed(world, 'z')], [true, false]);
});
