// T03 hardening: a box dropped high onto a thin 10-high ledge stops on it, never tunnels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, bx, box, rect, run } from '../../test/locked/helpers.js';

test('a box dropped in a 9000-high world stops on a thin 10-high ledge', () => {
  const world = makeWorld({ height: 9000, floor: false, solids: [rect('ledge', 800, 4000, 300, 10)], chars: [[100, 100]], boxes: [box('b', 850, 0, 2, 100, 100)] });
  run(world, 400);
  assert.equal(bx(world, 'b').y, 3900, 'box base rests exactly on the thin ledge top');
  assert.equal(bx(world, 'b').vy, 0);
  assert.equal(bx(world, 'b').grounded, true);
});
