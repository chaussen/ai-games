// T01 hardening: overlaps must be symmetric. Built from loops, 200 pairs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overlaps } from '../../src/shared/geom.js';

test('overlaps(a,b) === overlaps(b,a) for 200 loop-built pairs', () => {
  let checked = 0;
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 20; j++) {
      const a = { x: i * 7 - 30, y: j * 3 - 15, w: 10 + i, h: 20 + j };
      const b = { x: (i + j) * 5 - 40, y: j * 4 - 20, w: 30 - i, h: 15 + (j % 9) };
      assert.equal(overlaps(a, b), overlaps(b, a));
      checked++;
    }
  }
  assert.equal(checked, 200);
});
