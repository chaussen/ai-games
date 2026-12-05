// T28 hardening: the key on a rising lift, and a carrier falling on the tick someone else reaches the key (SPEC 15.1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld } from '../../src/shared/sim.js';
import { makeLevel, run, pitFloor, rect, R, GROUND } from '../locked/helpers.js';

const DOOR = { x: 2900, y: 1400, w: 200, h: 200 };
const find = (w, id) => w.chars.find((c) => c.id === id);

test('a character riding the lift up collects a key above the lift top position', () => {
  const lift = { id: 'p', w: 200, h: 40, from: { x: 1000, y: 1660 }, to: { x: 1000, y: 1200 }, speed: 4, plates: ['a'] };
  const key = { x: 1050, y: 1050, w: 60, h: 80 };
  const data = makeLevel({ chars: [[400, GROUND], [1050, 1560]], plates: [rect('a', 400, 1690, 120, 10)], platforms: [lift], key, door: { ...DOOR } });
  const w = createWorld(parseLevel(data));
  run(w, 1, {});
  assert.equal(w.key.carrier, null, 'not collected while still low');
  run(w, 140, {});
  assert.equal(find(w, 'c2').y, 1100, 'c2 reached the top');
  assert.equal(w.key.carrier, 'c2');
  assert.deepEqual([w.key.x, w.key.y], [1050, 1050], 'home unchanged');
});

test('the carrier falls on the tick another character starts to overlap the key: the other has it', () => {
  const key = { x: 1250, y: 1620, w: 60, h: 60 };
  const make = () => createWorld(parseLevel(makeLevel({ floor: false, solids: pitFloor(1400, 1700), bottom: 'open', chars: [[1100, GROUND], [500, GROUND]], key, door: { ...DOOR } })));
  const dry = make();
  let fell = null;
  for (let t = 0; t < 200 && fell === null; t++) {
    run(dry, 1, { c1: R });
    if (dry.out.some((o) => o.id === 'c1')) fell = dry.tick;
  }
  assert.ok(fell !== null, 'c1 falls in the dry run');
  const w = make();
  run(w, fell - 1, { c1: R });
  assert.equal(w.key.carrier, 'c1');
  // Setup only: c2 touches the key's left edge, so it starts to overlap on the very next tick.
  Object.assign(find(w, 'c2'), { x: 1150, y: GROUND });
  assert.equal(find(w, 'c2').x + 100, key.x, 'touching, not overlapping');
  run(w, 1, { c1: R, c2: R });
  assert.ok(w.out.some((o) => o.id === 'c1'), 'c1 fell on this tick');
  assert.equal(w.key.carrier, 'c2');
});
