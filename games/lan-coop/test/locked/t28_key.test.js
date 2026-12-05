// LOCKED. T28: the key. SPEC §15.1, §6.1 step 6b.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALK_SPEED } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot, removeCharacter, resetWorld } from '../../src/shared/sim.js';
import { makeLevel, run, pitFloor, rect, R, L, J, GROUND } from './helpers.js';

const DOOR = { x: 2900, y: 1400, w: 200, h: 200 };
const world = (chars, key, extra = {}) => createWorld(parseLevel(makeLevel({ chars, key, door: { ...DOOR }, ...extra })));
const ch = (w, id) => w.chars.find((c) => c.id === id);
const LOW_KEY = { x: 800, y: 1620, w: 60, h: 60 };

test('walking into the key collects it on the first tick of overlap', () => {
  const w = world([[100, GROUND], [2000, GROUND]], { ...LOW_KEY });
  let collectedAt = null;
  for (let t = 0; t < 100 && collectedAt === null; t++) {
    const before = ch(w, 'c1').x;
    run(w, 1, { c1: R });
    if (w.key.carrier !== null) {
      collectedAt = w.tick;
      assert.ok(ch(w, 'c1').x + 100 > 800, 'it overlaps now');
      assert.ok(before + 100 <= 800, 'it did not overlap before this tick');
    }
  }
  assert.equal(w.key.carrier, 'c1');
});

test('touching edges do not collect', () => {
  const w = world([[700, GROUND], [2000, GROUND]], { ...LOW_KEY });
  run(w, 20, {});
  assert.equal(w.key.carrier, null);
});

test('the key is not solid: it never slows, stops or lifts anyone, and presses no plate', () => {
  const w = world([[100, GROUND], [2000, GROUND]], { x: 300, y: 1450, w: 400, h: 250 }, { plates: [rect('p', 250, 1690, 100, 10)] });
  run(w, 20, { c1: R });
  assert.equal(ch(w, 'c1').x, 100 + 20 * WALK_SPEED);
  assert.equal(w.plates[0].pressed, true, 'pressed by c1, which stands on it');
  run(w, 30, { c1: R });
  assert.equal(w.plates[0].pressed, false, 'only the key overlaps the plate now');
  const jumper = world([[400, GROUND], [2000, GROUND]], { x: 400, y: 1400, w: 100, h: 60 });
  let top = GROUND;
  run(jumper, 40, (t) => { top = Math.min(top, ch(jumper, 'c1').y); return t === 0 ? { c1: J } : {}; });
  assert.equal(top, GROUND - 153, 'same jump height as without a key');
  assert.equal(jumper.key.carrier, 'c1');
});

test('the carrier keeps the key; its home rect never changes', () => {
  const w = world([[100, GROUND], [2000, GROUND]], { ...LOW_KEY });
  run(w, 100, (t) => ({ c1: t < 70 ? R : L }));
  assert.equal(w.key.carrier, 'c1');
  assert.deepEqual(w.key, { ...LOW_KEY, carrier: 'c1' });
  assert.deepEqual(snapshot(w).key, { ...LOW_KEY, carrier: 'c1' });
});

test('two characters reach it on the same tick: the lowest id wins, from either side', () => {
  const key = { x: 1000, y: 1620, w: 60, h: 60 };
  for (const [left, right] of [['c1', 'c2'], ['c2', 'c1']]) {
    const pos = { [left]: [830, GROUND], [right]: [1130, GROUND] };
    const w = world([pos.c1, pos.c2], { ...key });
    for (let t = 0; t < 20 && w.key.carrier === null; t++) run(w, 1, { [left]: R, [right]: L });
    assert.ok(ch(w, 'c1').x + 100 > 1000 && ch(w, 'c1').x < 1060, `${left} on the left: c1 overlaps the key`);
    assert.ok(ch(w, 'c2').x + 100 > 1000 && ch(w, 'c2').x < 1060, `${left} on the left: c2 overlaps the key`);
    assert.equal(w.key.carrier, 'c1', `${left} on the left`);
  }
});

test('no passing: another character touching the key does not take it', () => {
  const w = world([[650, GROUND], [1200, GROUND]], { x: 800, y: 1620, w: 200, h: 60 });
  run(w, 10, { c1: R });
  assert.equal(w.key.carrier, 'c1');
  run(w, 60, { c1: L, c2: L });
  assert.ok(ch(w, 'c2').x < 1000, 'c2 overlaps the key home');
  assert.equal(w.key.carrier, 'c1');
});

test('the carrier falls: the key goes home that tick, and someone else can take it', () => {
  const w = world([[1100, GROUND], [500, GROUND]], { x: 1250, y: 1620, w: 60, h: 60 }, { floor: false, solids: pitFloor(1400, 1700), bottom: 'open' });
  let dropped = false;
  for (let t = 0; t < 120 && !dropped; t++) {
    run(w, 1, { c1: R });
    if (w.key.carrier === 'c1') continue;
    if (w.out.some((o) => o.id === 'c1')) {
      assert.equal(w.key.carrier, null, 'no carrier on the tick c1 fell');
      dropped = true;
    }
  }
  assert.ok(dropped);
  run(w, 80, { c2: R });
  assert.equal(w.key.carrier, 'c2');
});

test('removeCharacter and resetWorld drop the key at once', () => {
  const w = world([[100, GROUND], [2000, GROUND], [2200, GROUND]], { ...LOW_KEY });
  run(w, 70, { c1: R });
  assert.equal(w.key.carrier, 'c1');
  assert.equal(resetWorld(w).key.carrier, null);
  removeCharacter(w, 'c1');
  assert.equal(w.key.carrier, null);
  assert.equal(snapshot(w).key.carrier, null);
});

test('a level without a key never has one', () => {
  const w = createWorld(parseLevel(makeLevel({ chars: [[100, GROUND], [300, GROUND]] })));
  run(w, 100, { c1: R, c2: R });
  assert.equal(w.key, null);
  assert.equal(snapshot(w).key, null);
});
