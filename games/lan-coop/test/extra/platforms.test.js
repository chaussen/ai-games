// T15 hardening: two moving platforms, three characters, random keys, no overlaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, run, randomInputs, seedCount } from '../../test/locked/helpers.js';

const GROUND = 1600;
const plateA = { id: 'a', x: 400, y: 1690, w: 120, h: 10 };
const plateZ = { id: 'z', x: 1500, y: 1690, w: 150, h: 10 };
const lift = { id: 'p', w: 200, h: 40, from: { x: 1000, y: 1660 }, to: { x: 1000, y: 1200 }, speed: 5, plates: ['a', 'z'] };
const slider = { id: 'q', w: 150, h: 40, from: { x: 800, y: 1300 }, to: { x: 1500, y: 1300 }, speed: 3, plates: ['z'] };

const options = {
  chars: [[400, GROUND], [1050, 1560], [700, GROUND]],
  plates: [plateA, plateZ],
  boxes: [{ id: 'b', x: 1300, y: 1600, w: 100, h: 100, weight: 1 }],
  solids: [{ id: 'shelf', x: 300, y: 1300, w: 400, h: 40 }],
  platforms: [lift, slider],
};

test('two platforms, three characters, random keys: no overlap and no crush', () => {
  for (let seed = 1; seed <= seedCount(6); seed++) {
    const world = makeWorld(options);
    const frames = randomInputs(seed, ['c1', 'c2', 'c3'], 600);
    let liftMoved = false;
    for (const frame of frames) {
      run(world, 1, frame);
      if (world.platforms[0].y < lift.from.y) liftMoved = true;
    }
    assert.ok(liftMoved, `seed ${seed}: the lift never moved, so the run proved nothing`);
  }
});
