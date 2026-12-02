// T09 hardening: a five-high stack walked left and right keeps all five x values equal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, run } from '../../test/locked/helpers.js';

test('five-high stack stays in one column across 600 ticks', () => {
  const G = 1600; // helpers GROUND for CHAR_H=100 on FLOOR_Y=1700
  const chars = [[500, G], [500, G - 100], [500, G - 200], [500, G - 300], [500, G - 400]];
  const world = makeWorld({ chars });
  for (let i = 0; i < 600; i++) {
    // alternate direction every 20 ticks so the stack walks both ways and hits edges
    const dir = Math.floor(i / 20) % 2 === 0 ? { right: true } : { left: true };
    run(world, 1, { c1: dir });
    const xs = world.chars.map((c) => c.x);
    assert.ok(xs.every((x) => x === xs[0]), `stack split at tick ${i}: ${xs.join(',')}`);
  }
});
