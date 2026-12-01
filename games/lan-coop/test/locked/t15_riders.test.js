// LOCKED. T15: moving platforms carry riders and never crush them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, makeLevel, ch, pf, bx, box, rect, run, R, J, GROUND, assertMirrors, randomInputs, seedCount } from './helpers.js';

const PLATE = rect('a', 400, 1690, 120, 10);
const ON_PLATE = [400, GROUND];
const OFF = { right: true };
const lift = (extra) => ({ id: 'p', w: 200, h: 40, from: { x: 1000, y: 1660 }, to: { x: 1000, y: 1200 }, speed: 4, plates: ['a'], ...extra });
const world = (extra = {}, platform = lift()) => makeWorld({ plates: [PLATE], platforms: [platform], ...extra });
const touching = (w, id, label) => {
  assert.equal(ch(w, id).y + 100, pf(w, 'p').y, `${label}: rider lost contact at tick ${w.tick}`);
  assert.equal(ch(w, id).grounded, true, `${label}: rider not grounded at tick ${w.tick}`);
};

test('a rider goes up in contact on every tick', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1560]] });
  for (let i = 0; i < 140; i++) { run(w, 1); touching(w, 'c2', 'up'); }
  assert.equal(ch(w, 'c2').y, 1100);
});

for (const speed of [4, 12]) {
  test(`a rider goes down in contact on every tick (speed ${speed})`, () => {
    const w = world({ chars: [ON_PLATE, [1050, 1560]] }, lift({ speed }));
    run(w, 130);
    for (let i = 0; i < 180; i++) { run(w, 1, i < 15 ? { c1: OFF } : {}); touching(w, 'c2', 'down'); }
    assert.equal(ch(w, 'c2').y, 1560);
  });
}

test('a whole stack and a neighbour ride together', () => {
  const w = world({ chars: [ON_PLATE, [1000, 1560], [1100, 1560]], boxes: [box('b', 1000, 1460)] });
  run(w, 140);
  assert.deepEqual([ch(w, 'c2').y, ch(w, 'c3').y, bx(w, 'b').y], [1100, 1100, 1000]);
});

const slider = lift({ from: { x: 1000, y: 1300 }, to: { x: 1600, y: 1300 } });

test('a sideways platform carries its riders', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1200]], boxes: [box('b', 1050, 1100)] }, slider);
  run(w, 20);
  assert.deepEqual([pf(w, 'p').x, ch(w, 'c2').x, bx(w, 'b').x], [1080, 1130, 1130]);
  run(w, 200);
  assert.deepEqual([pf(w, 'p').x, ch(w, 'c2').x, ch(w, 'c2').y], [1600, 1650, 1200]);
});

test('touching riders stay side by side on a sideways platform', () => {
  for (const chars of [[ON_PLATE, [1000, 1200], [1100, 1200]], [ON_PLATE, [1100, 1200], [1000, 1200]]]) {
    const w = world({ chars }, slider);
    run(w, 200);
    assert.deepEqual([ch(w, 'c2').x, ch(w, 'c3').x], [chars[1][0] + 600, chars[2][0] + 600]);
  }
});

test('a rider can walk on a moving platform', () => {
  const w = world({ chars: [ON_PLATE, [1000, 1200]] }, slider);
  run(w, 5, { c2: R });
  assert.deepEqual([pf(w, 'p').x, ch(w, 'c2').x], [1020, 1070]);
});

test('a rider can jump on a rising lift and on a sinking lift', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1560]] });
  run(w, 20);
  run(w, 1, { c2: J });
  assert.ok(ch(w, 'c2').y + 100 < pf(w, 'p').y);
  run(w, 150);
  touching(w, 'c2', 'after landing');
  run(w, 20, { c1: OFF });
  run(w, 1, { c2: J });
  assert.ok(ch(w, 'c2').y + 100 < pf(w, 'p').y);
});

test('a ceiling stops a loaded lift; it continues once the rider steps off', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1560]], solids: [rect('roof', 1000, 1130, 200, 50)] });
  run(w, 200);
  assert.deepEqual([ch(w, 'c2').y, pf(w, 'p').y], [1180, 1280]);
  run(w, 20, { c2: R });
  run(w, 100);
  assert.equal(pf(w, 'p').y, 1200);
  assert.equal(ch(w, 'c2').y, GROUND);
});

test('a wall holds a rider while the platform slides out from underneath', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1200]], solids: [rect('bar', 1300, 1200, 50, 100)] }, slider);
  run(w, 55);
  assert.deepEqual([ch(w, 'c2').x, ch(w, 'c2').y], [1200, 1200]);
  run(w, 200);
  assert.deepEqual([ch(w, 'c2').x, ch(w, 'c2').y, pf(w, 'p').x], [1200, GROUND, 1600]);
});

test('a sideways platform with a rider still stops at a body in its way', () => {
  const w = world({ chars: [ON_PLATE, [1050, 1200], [1400, GROUND]], solids: [rect('shelf', 1400, 1340, 200, 60)], boxes: [box('b', 1400, 1240)] }, slider);
  run(w, 200);
  assert.deepEqual([pf(w, 'p').x, ch(w, 'c2').x, bx(w, 'b').x], [1200, 1250, 1400]);
});

test('someone mostly standing on a fixed ledge is not taken down by the lift', () => {
  const w = world({ chars: [ON_PLATE, [930, 1200]], solids: [rect('ledge', 800, 1300, 200, 40)] }, lift({ from: { x: 1000, y: 1300 }, to: { x: 1000, y: 1660 } }));
  run(w, 150);
  assert.deepEqual([ch(w, 'c2').x, ch(w, 'c2').y, pf(w, 'p').y], [930, 1200, 1660]);
});

const data = makeLevel({
  width: 2000,
  chars: [[400, GROUND], [1050, 1560], [700, GROUND]],
  plates: [PLATE, rect('z', 1500, 1690, 150, 10)],
  boxes: [box('b', 1300, 1600), box('h', 100, 1580, 2, 200, 120)],
  solids: [rect('shelf', 300, 1300, 500, 40)],
  platforms: [lift({ plates: ['a', 'z'] }), { id: 'q', w: 200, h: 40, from: { x: 800, y: 1000 }, to: { x: 1400, y: 1000 }, speed: 3, plates: ['z'] }],
});

test('platform play never overlaps and is the same left and right', () => {
  for (let seed = 1; seed <= seedCount(12); seed++) assertMirrors(data, randomInputs(seed, ['c1', 'c2', 'c3'], 900), `seed ${seed}`);
});
