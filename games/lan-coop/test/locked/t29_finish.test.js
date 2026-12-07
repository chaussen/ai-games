// LOCKED. T29: the door and finishing the level. SPEC §15.2, §6.1 step 6b.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step, snapshot, removeCharacter, resetWorld } from '../../src/shared/sim.js';
import { makeLevel, run, assertSane, pitFloor, rect, R, L, GROUND } from './helpers.js';

const DOOR = { x: 2000, y: 1500, w: 300, h: 200 };
const LOW_KEY = { x: 800, y: 1620, w: 60, h: 60 };
const HIGH_KEY = { x: 800, y: 100, w: 60, h: 60 };
const ch = (w, id) => w.chars.find((c) => c.id === id);
const inDoor = (c) => c.x < DOOR.x + DOOR.w && DOOR.x < c.x + c.w && c.y < DOOR.y + DOOR.h && DOOR.y < c.y + c.h;
const goTo = (w, targets) => Object.fromEntries(Object.entries(targets).map(([id, x]) => {
  const c = ch(w, id);
  return [id, !c || c.x === x ? {} : c.x < x ? R : L];
}));

function level(extra = {}) {
  return createWorld(parseLevel(makeLevel({ chars: [[100, GROUND], [300, GROUND]], key: { ...LOW_KEY }, door: { ...DOOR }, ...extra })));
}

test('finished on the tick the key carrier and everyone else are at the door', () => {
  const w = level();
  let all = false;
  for (let t = 0; t < 300 && w.finished === false; t++) {
    all = w.chars.every(inDoor);
    run(w, 1, goTo(w, { c1: 2000, c2: 2150 }));
  }
  assert.notEqual(w.finished, false);
  assert.equal(all, false, 'not everyone was at the door on the tick before');
  assert.ok(w.chars.every(inDoor));
  assert.equal(w.finished, w.tick);
  assert.equal(w.key.carrier, 'c2', 'c2 walked through the key first');
  assert.equal(snapshot(w).finished, true);
});

test('everyone at the door without the key: not finished', () => {
  const w = level({ key: { ...HIGH_KEY } });
  run(w, 300, (t) => goTo(w, { c1: 2000, c2: 2150 }));
  assert.ok(w.chars.every(inDoor));
  assert.equal(w.finished, false);
  assert.equal(snapshot(w).finished, false);
});

test('one character away from the door: not finished', () => {
  const w = level({ chars: [[300, GROUND], [100, GROUND]] });
  run(w, 300, (t) => goTo(w, { c1: 2000 }));
  assert.equal(w.key.carrier, 'c1');
  assert.ok(inDoor(ch(w, 'c1')));
  assert.equal(w.finished, false);
});

test('a character still out: not finished; once it is gone for good, finished', () => {
  const data = makeLevel({
    floor: false, solids: [...pitFloor(1400, 1700), rect('ceiling', 1400, 0, 300, 100)], bottom: 'open',
    chars: [[1800, GROUND], [1900, GROUND], [1300, GROUND]], key: { x: 2050, y: 1620, w: 60, h: 60 }, door: { ...DOOR },
  });
  const w = createWorld(parseLevel(data));
  // The ceiling covers the top of the pit, so the fallen c3 stays out (D8: one tick otherwise).
  run(w, 50, (t) => (t < 10 ? { c3: R } : {}));
  assert.ok(w.out.some((o) => o.id === 'c3'), 'c3 walked into the pit, and the ceiling keeps it out');
  run(w, 40, (t) => goTo(w, { c1: 2000, c2: 2150 }));
  assert.ok(w.chars.filter((c) => c.id !== 'c3').every(inDoor), 'c1 and c2 are at the door');
  assert.ok(w.out.some((o) => o.id === 'c3'), 'c3 is still out');
  assert.equal(w.finished, false);
  removeCharacter(w, 'c3');
  run(w, 1, {});
  assert.equal(w.finished, w.tick);
});

test('it stays finished after they leave the door, until the level resets', () => {
  const w = level();
  run(w, 300, (t) => goTo(w, { c1: 2000, c2: 2150 }));
  const at = w.finished;
  assert.notEqual(at, false);
  run(w, 100, { c1: L, c2: L });
  assert.equal(w.finished, at);
  assert.equal(resetWorld(w).finished, false);
});

test('a level without a key never finishes', () => {
  const w = createWorld(parseLevel(makeLevel({ chars: [[100, GROUND], [300, GROUND]] })));
  run(w, 200, { c1: R, c2: R });
  assert.equal(w.finished, false);
  assert.equal(snapshot(w).finished, false);
});

// A recorded two-player run through levels/testbed.json. Each entry is "ticks:c1keys/c2keys",
// keys are letters L, R, J ("-" for none). c1 climbs c2 for the key, both jump the pit, c1 climbs
// to the ledge from c2's head while c2 stands on the lift, c1 holds the plate so the lift raises c2.
const TESTBED_RUN = [
  '66:-/R 70:R/- 2:-/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 17:L/- 2:-/- 43:R/- 35:RJ/- 1:-/- 37:-/R 28:-/RJ 5:-/R 1:-/-',
  '48:-/R 15:-/RJ 15:-/R 6:-/- 36:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/- 1:R/- 1:RJ/-',
  '1:R/- 1:RJ/- 2:R/- 87:-/- 50:-/R',
].join(' ').split(' ');

function framesOf(entries) {
  const keys = (code) => ({ left: code.includes('L'), right: code.includes('R'), jump: code.includes('J') });
  return entries.flatMap((entry) => {
    const [count, both] = entry.split(':');
    const [a, b] = both.split('/');
    return Array.from({ length: Number(count) }, () => ({ c1: keys(a), c2: keys(b) }));
  });
}

test('testbed: the recorded two-player run finishes the level', () => {
  const data = JSON.parse(readFileSync(new URL('../../levels/testbed.json', import.meta.url), 'utf8'));
  const w = createWorld(parseLevel(data));
  const frames = framesOf(TESTBED_RUN);
  for (const frame of frames) {
    step(w, frame);
    assertSane(w, 'testbed run:');
  }
  assert.notEqual(w.finished, false, `not finished after ${frames.length} ticks: ${JSON.stringify(snapshot(w))}`);
  assert.equal(w.key.carrier, 'c1');
  assert.deepEqual(w.out, []);
});
