// LOCKED. T14: moving platforms without riders; they stop rather than crush (design rule P-6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, pf, bx, box, rect, run, R, GROUND } from './helpers.js';

const PLATE = rect('a', 400, 1690, 120, 10);
const ON_PLATE = [400, GROUND];
const mover = (extra) => ({ id: 'p', w: 200, h: 40, from: { x: 1000, y: 1660 }, to: { x: 1000, y: 1200 }, speed: 7, plates: ['a'], ...extra });
const pos = (world) => [pf(world, 'p').x, pf(world, 'p').y];

test('a pressed platform moves toward "to" at its speed and stops exactly there', () => {
  const world = makeWorld({ chars: [ON_PLATE], plates: [PLATE], platforms: [mover()] });
  run(world, 1);
  assert.deepEqual(pos(world), [1000, 1653]);
  run(world, 9);
  assert.deepEqual(pos(world), [1000, 1590]);
  run(world, 100);
  assert.deepEqual(pos(world), [1000, 1200]);
});

test('without pressure it stays at "from"', () => {
  const world = makeWorld({ chars: [[100, GROUND]], plates: [PLATE], platforms: [mover()] });
  run(world, 60);
  assert.deepEqual(pos(world), [1000, 1660]);
});

test('when released it goes back to "from"', () => {
  const world = makeWorld({ chars: [ON_PLATE], plates: [PLATE], platforms: [mover()] });
  run(world, 100);
  run(world, 15, { c1: R });
  assert.ok(ch(world, 'c1').x >= 520);
  run(world, 100);
  assert.deepEqual(pos(world), [1000, 1660]);
});

test('any one of several linked plates is enough', () => {
  const world = makeWorld({ chars: [[2000, GROUND]], plates: [PLATE, rect('z', 2000, 1690, 120, 10)], platforms: [mover({ plates: ['a', 'z'] })] });
  run(world, 100);
  assert.deepEqual(pos(world), [1000, 1200]);
});

test('platforms can move sideways', () => {
  const world = makeWorld({ chars: [ON_PLATE], plates: [PLATE], platforms: [mover({ from: { x: 1000, y: 1000 }, to: { x: 1600, y: 1000 }, speed: 5 })] });
  run(world, 10);
  assert.deepEqual(pos(world), [1050, 1000]);
  run(world, 200);
  assert.deepEqual(pos(world), [1600, 1000]);
});

test('a platform is solid from the side', () => {
  const world = makeWorld({ chars: [[500, GROUND]], platforms: [mover({ from: { x: 900, y: 1620 }, to: { x: 900, y: 1200 }, plates: [] })] });
  run(world, 60, { c1: R });
  assert.equal(ch(world, 'c1').x, 800);
});

test('characters and boxes can stand on a still platform', () => {
  const world = makeWorld({ chars: [[1000, 800]], boxes: [box('b', 1100, 600)], platforms: [mover({ from: { x: 1000, y: 1300 }, to: { x: 1000, y: 900 }, plates: [] })] });
  run(world, 100);
  assert.equal(ch(world, 'c1').y, 1200);
  assert.equal(ch(world, 'c1').grounded, true);
  assert.equal(bx(world, 'b').y, 1200);
});

const down = mover({ from: { x: 1000, y: 1300 }, to: { x: 1000, y: 1660 } });

test('moving down, it stops on a head without crushing, then goes on', () => {
  const world = makeWorld({ chars: [ON_PLATE, [1050, GROUND]], plates: [PLATE], platforms: [down] });
  run(world, 120);
  assert.deepEqual(pos(world), [1000, 1560]);
  assert.deepEqual([ch(world, 'c2').x, ch(world, 'c2').y], [1050, GROUND]);
  run(world, 30, { c2: R });
  run(world, 60);
  assert.deepEqual(pos(world), [1000, 1660]);
});

test('moving down, it stops on a box', () => {
  const world = makeWorld({ chars: [ON_PLATE], plates: [PLATE], boxes: [box('b', 1150, 1600)], platforms: [down] });
  run(world, 120);
  assert.deepEqual(pos(world), [1000, 1560]);
  assert.deepEqual([bx(world, 'b').x, bx(world, 'b').y], [1150, 1600]);
});

test('moving sideways, it stops against a body instead of pushing it', () => {
  const world = makeWorld({ chars: [ON_PLATE, [1100, GROUND]], plates: [PLATE], platforms: [mover({ from: { x: 700, y: 1620 }, to: { x: 1500, y: 1620 } })] });
  run(world, 120);
  assert.deepEqual(pos(world), [900, 1620]);
  assert.equal(ch(world, 'c2').x, 1100);
});

test('it stops under a fixed block', () => {
  const world = makeWorld({ chars: [ON_PLATE], plates: [PLATE], solids: [rect('roof', 1100, 1100, 200, 50)], platforms: [mover()] });
  run(world, 150);
  assert.deepEqual(pos(world), [1000, 1200]);
  const lower = makeWorld({ chars: [ON_PLATE], plates: [PLATE], solids: [rect('roof', 1100, 1250, 200, 50)], platforms: [mover()] });
  run(lower, 150);
  assert.deepEqual(pos(lower), [1000, 1300]);
});
