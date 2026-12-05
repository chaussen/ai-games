// T29 hardening: four characters stacked two-high inside the door finish the level, and a key
// collected on a tick when everyone is already in the door finishes on that same tick (SPEC 15.2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step, snapshot } from '../../src/shared/sim.js';
import { makeLevel, GROUND } from '../locked/helpers.js';

const DOOR = { x: 2000, y: 1500, w: 300, h: 200 };
const find = (w, id) => w.chars.find((c) => c.id === id);

test('four characters stacked two-high inside the door finish the level', () => {
  // c1 starts on the key, so it carries the key from the first tick on.
  const data = makeLevel({
    chars: [[100, GROUND], [300, GROUND], [500, GROUND], [700, GROUND]],
    key: { x: 120, y: 1620, w: 60, h: 60 },
    door: { ...DOOR },
  });
  const w = createWorld(parseLevel(data));
  step(w, {});
  assert.equal(w.key.carrier, 'c1');
  assert.equal(w.finished, false, 'not yet: the others are still outside');

  // Stacked two-high, two wide, all inside the door rect; edges only touch.
  const spots = { c1: [2000, 1600], c2: [2100, 1600], c3: [2000, 1500], c4: [2100, 1500] };
  for (const [id, [x, y]] of Object.entries(spots)) Object.assign(find(w, id), { x, y });
  assert.ok(w.chars.every((c) => c.x >= DOOR.x && c.x + c.w <= DOOR.x + DOOR.w && c.y >= DOOR.y && c.y + c.h <= DOOR.y + DOOR.h));

  const at = w.tick + 1;
  step(w, {});
  assert.equal(w.chars.length, 4);
  assert.equal(w.finished, at, 'finished on the first tick the stack is in the door');
  assert.equal(snapshot(w).finished, true);
  assert.equal(w.key.carrier, 'c1');
});

test('key collected on the tick everyone is already in the door: finished on that same tick', () => {
  // c1 and c2 both stand in the door. The key sits where only c2 overlaps it.
  const data = makeLevel({
    chars: [[2000, GROUND], [2150, GROUND]],
    key: { x: 2220, y: 1620, w: 60, h: 60 },
    door: { ...DOOR },
  });
  const w = createWorld(parseLevel(data));
  assert.equal(w.key.carrier, null, 'nobody has the key before the first tick');
  assert.equal(w.finished, false);

  step(w, {});
  assert.equal(w.key.carrier, 'c2', 'c2 collects the key on this tick');
  assert.equal(w.finished, 1, 'finished on the same tick the key was collected');
  assert.equal(snapshot(w).finished, true);
});
