// T13 hardening: snapshot reports the same plate state as the world, tick by tick.
import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot } from '../../src/shared/sim.js';
import { makeWorld, run, R, rect } from '../../test/locked/helpers.js';

const GROUND = 1600;

test('snapshot plates match the world at creation and after every tick', () => {
  const world = makeWorld({ chars: [[500, GROUND]], plates: [rect('a', 700, 1690, 120, 10)] });
  const compare = () => {
    const snap = snapshot(world);
    assert.equal(snap.plates.length, world.plates.length);
    world.plates.forEach((plate, i) => {
      assert.equal(snap.plates[i].id, plate.id);
      assert.equal(snap.plates[i].pressed, plate.pressed, `plate ${plate.id} differs at tick ${world.tick}`);
    });
  };

  compare();
  const seen = new Set([world.plates[0].pressed]);
  for (let t = 0; t < 40; t++) {
    run(world, 1, { c1: R });
    compare();
    seen.add(world.plates[0].pressed);
  }
  // The walk crosses the plate, so the test is not trivially comparing false to false.
  assert.deepEqual([...seen], [false, true]);
});
