// LOCKED. T11: one walker pushes one light thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, bx, box, rect, run, R, L, GROUND } from './helpers.js';

const UP1 = GROUND - 100;

test('a light box is pushed at full walking speed', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('b', 700, 1600)] });
  run(world, 30, { c1: R });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'b').x], [800, 900]);
});

test('pushing works to the left too', () => {
  const world = makeWorld({ chars: [[900, GROUND]], boxes: [box('b', 700, 1600)] });
  run(world, 30, { c1: L });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'b').x], [600, 500]);
});

test('a standing character can be pushed', () => {
  for (const chars of [[[500, GROUND], [700, GROUND]], [[700, GROUND], [500, GROUND]]]) {
    const world = makeWorld({ chars });
    const walker = chars[0][0] === 500 ? 'c1' : 'c2';
    run(world, 30, { [walker]: R });
    assert.deepEqual(world.chars.map((c) => c.x).sort((a, b) => a - b), [800, 900]);
  }
});

test('pushing stops flush against a wall', () => {
  const world = makeWorld({ solids: [rect('wall', 1003, 1500, 100, 200)], chars: [[500, GROUND]], boxes: [box('b', 700, 1600)] });
  run(world, 100, { c1: R });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'b').x], [803, 903]);
});

test('pushing stops at the edge of the world', () => {
  const world = makeWorld({ chars: [[400, GROUND]], boxes: [box('b', 200, 1600)] });
  run(world, 100, { c1: L });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'b').x], [100, 0]);
});

test('one walker cannot push two light boxes in a row', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('a', 700, 1600), box('b', 800, 1600)] });
  run(world, 60, { c1: R });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'a').x, bx(world, 'b').x], [600, 700, 800]);
});

test('a lone box stops when it meets another box', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('a', 700, 1600), box('b', 950, 1600)] });
  run(world, 60, { c1: R });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'a').x, bx(world, 'b').x], [750, 850, 950]);
});

test('one walker cannot push a box with a standing character behind it', () => {
  const world = makeWorld({ chars: [[500, GROUND], [800, GROUND]], boxes: [box('b', 700, 1600)] });
  run(world, 60, { c1: R });
  assert.deepEqual([ch(world, 'c1').x, bx(world, 'b').x, ch(world, 'c2').x], [600, 700, 800]);
});

test('a box can be pushed off a ledge, then falls', () => {
  const world = makeWorld({ solids: [rect('ledge', 0, 1300, 900, 400)], chars: [[500, 1200]], boxes: [box('b', 700, 1200)] });
  run(world, 30, { c1: R });
  run(world, 90);
  assert.deepEqual([bx(world, 'b').x, bx(world, 'b').y], [900, 1600]);
  assert.deepEqual([ch(world, 'c1').x, ch(world, 'c1').y], [800, 1200]);
});

test('whatever is on a pushed box rides along and adds no weight', () => {
  const world = makeWorld({ chars: [[500, GROUND]], boxes: [box('low', 700, 1600), box('top', 700, 1500)] });
  run(world, 30, { c1: R });
  assert.deepEqual([bx(world, 'low').x, bx(world, 'top').x], [900, 900]);
});

test('whoever is on a pushed character rides along', () => {
  const world = makeWorld({ chars: [[500, GROUND], [700, GROUND], [700, UP1]] });
  run(world, 30, { c1: R });
  assert.deepEqual([ch(world, 'c2').x, ch(world, 'c3').x], [900, 900]);
});

test('walking on top of a box does not move it', () => {
  const world = makeWorld({ chars: [[500, UP1]], boxes: [box('b', 500, 1600)] });
  run(world, 6, { c1: R });
  assert.equal(bx(world, 'b').x, 500);
  assert.equal(ch(world, 'c1').x, 560);
});
