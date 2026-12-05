// T27 hardening: a character returns while another stands on its spawn holding a box on its head (SPEC 5, 14.4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FALL_RETURN_TICKS, COYOTE_TICKS } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld } from '../../src/shared/sim.js';
import { makeLevel, run, pitFloor, box, R, GROUND } from '../../test/locked/helpers.js';

const find = (list, id) => list.find((b) => b.id === id);

test('a character returns on top of a box held on the head of whoever stands on its spawn', () => {
  const data = makeLevel({ floor: false, solids: pitFloor(1400, 1700), bottom: 'open', chars: [[1300, GROUND], [100, GROUND]], boxes: [box('b', 2000, 1600)] });
  const world = createWorld(parseLevel(data));
  let fell = null;
  for (let t = 0; t < 200 && fell === null; t++) {
    run(world, 1, { c1: R });
    if (world.out.some((o) => o.id === 'c1')) fell = world.tick;
  }
  assert.ok(fell !== null, 'c1 fell');
  // Setup only: c2 stands on c1's spawn with the box on its head.
  Object.assign(find(world.chars, 'c2'), { x: 1300, y: GROUND });
  Object.assign(find(world.boxes, 'b'), { x: 1300, y: GROUND - 100 });
  run(world, fell + FALL_RETURN_TICKS - 1 - world.tick, { c1: { jump: true } });
  assert.equal(find(world.chars, 'c1'), undefined, 'still out one tick early');
  run(world, 1, {});
  const c1 = find(world.chars, 'c1');
  assert.ok(c1, 'back on time');
  // Fresh at step 1b; step 3 of the same tick then finds it standing, so coyote is full (SPEC 6.3).
  assert.deepEqual([c1.x, c1.y, c1.vy, c1.jumpWasDown, c1.coyote, c1.buffer], [1300, GROUND - 200, 0, false, COYOTE_TICKS, 0], 'fresh, two places up');
  assert.deepEqual([find(world.chars, 'c2').y, find(world.boxes, 'b').y], [GROUND, GROUND - 100], 'nothing below was moved');
  run(world, 10, {});
  assert.deepEqual(world.chars.map((c) => [c.id, c.x, c.y, c.grounded]), [['c1', 1300, GROUND - 200, true], ['c2', 1300, GROUND, true]], 'the column stands');
  assert.deepEqual(world.out, []);
});
