// T26 hardening: falls of a three-high column and of a rider leaving a moving lift (SPEC 14.3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld } from '../../src/shared/sim.js';
import { makeLevel, run, pitFloor, rect, R, GROUND } from '../../test/locked/helpers.js';

const has = (list, id) => list.some((b) => b.id === id);

test('a character carrying two others walks into the pit: all three fall out, never overlapping', () => {
  const data = makeLevel({ floor: false, solids: pitFloor(1400, 1700), bottom: 'open', chars: [[1300, GROUND], [100, GROUND], [300, GROUND]] });
  const world = createWorld(parseLevel(data));
  // Setup only: c2 on c1's head, c3 on c2's head.
  Object.assign(world.chars[1], { x: 1300, y: GROUND - 100 });
  Object.assign(world.chars[2], { x: 1300, y: GROUND - 200 });
  run(world, 5, {});
  assert.deepEqual(world.chars.map((c) => c.y), [GROUND, GROUND - 100, GROUND - 200], 'the column stands still first');
  // run() checks every tick that nothing overlaps and nothing leaves the world.
  // Stop as soon as the column is gone: since T27 a fallen character comes back after FALL_RETURN_TICKS.
  for (let t = 0; t < 150 && world.chars.length > 0; t++) run(world, 1, { c1: R });
  assert.deepEqual(world.chars, []);
  assert.deepEqual(world.out.map((o) => o.id).sort(), ['c1', 'c2', 'c3']);
  assert.ok(world.out.every((o) => o.kind === 'char'));
  assert.equal(world.out[0].id, 'c1', 'the bottom of the column reaches the edge first');
});

test('a character on a moving lift steps off into the pit while the lift moves', () => {
  const lift = { id: 'lift', w: 200, h: 40, from: { x: 1400, y: 1660 }, to: { x: 1400, y: 1300 }, speed: 10, plates: ['a'] };
  const data = makeLevel({
    floor: false, solids: pitFloor(1400, 1700), bottom: 'open',
    chars: [[1300, GROUND], [300, GROUND]], plates: [rect('a', 300, 1690, 100, 10)], platforms: [lift],
  });
  const world = createWorld(parseLevel(data));
  // Setup only: c1 stands on the lift; c2 stands on the plate, so the lift rises from the first tick.
  Object.assign(world.chars[0], { x: 1450, y: 1660 - 100 });
  run(world, 3, {});
  assert.ok(world.platforms[0].y < 1660, 'the lift is rising');
  assert.equal(world.chars[0].y + 100, world.platforms[0].y, 'c1 rides the lift');

  // Stop as soon as c1 is out: since T27 it comes back after FALL_RETURN_TICKS and could fall again.
  let leftAt = null;
  for (let t = 0; t < 200 && has(world.chars, 'c1'); t++) run(world, 1, () => {
    const c1 = world.chars.find((c) => c.id === 'c1');
    if (!c1) return {};
    if (leftAt === null && c1.x >= 1600) leftAt = world.platforms[0].y;
    return c1.x < 1600 ? { c1: R } : {};
  });
  assert.ok(leftAt !== null && leftAt > 1300 && leftAt < 1660, `c1 stepped off while the lift was moving (lift y ${leftAt})`);
  assert.equal(has(world.chars, 'c1'), false, 'c1 fell out');
  assert.deepEqual(world.out.map((o) => o.id), ['c1']);
  assert.ok(has(world.chars, 'c2'), 'c2 stays on the plate');
  assert.equal(world.platforms[0].y, 1300, 'the lift kept going to its top');
});
