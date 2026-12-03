// T11 hardening: one light box shuttled between two walls 20 times; every stop lands exactly flush.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, bx, box, rect, run, R, L } from '../../test/locked/helpers.js';

test('a light box shuttled between two walls 20 times keeps exact positions', () => {
  const G = 1600; // GROUND in the helpers: CHAR_H=100 on FLOOR_Y=1700
  const world = makeWorld({
    solids: [rect('wallL', 0, 1500, 100, 200), rect('wallR', 700, 1500, 100, 200)],
    chars: [[100, G], [600, G], [900, G], [1100, G]],
    boxes: [box('b', 200, G)],
  });
  const b = bx(world, 'b');
  const c1 = ch(world, 'c1');
  const c2 = ch(world, 'c2');

  for (let leg = 1; leg <= 20; leg++) {
    const rightward = leg % 2 === 1;
    if (rightward) {
      run(world, 40, { c2: R }); // the idle pusher walks back to its wall
      run(world, 40, { c1: R }); // then the other one pushes the box flush against it
      assert.equal(b.x, 500, `leg ${leg}: box stopped at ${b.x}, not flush at 500`);
      assert.equal(c1.x, 400, `leg ${leg}: pusher at ${c1.x}, not flush behind the box`);
      assert.equal(c2.x, 600, `leg ${leg}: idle pusher at ${c2.x}, not flush at the right wall`);
    } else {
      run(world, 40, { c1: L });
      run(world, 40, { c2: L });
      assert.equal(b.x, 200, `leg ${leg}: box stopped at ${b.x}, not flush at 200`);
      assert.equal(c2.x, 300, `leg ${leg}: pusher at ${c2.x}, not flush behind the box`);
      assert.equal(c1.x, 100, `leg ${leg}: idle pusher at ${c1.x}, not flush at the left wall`);
    }
    // Nothing drifts vertically either: the box and both pushers stay on the floor.
    assert.equal(b.y, G, `leg ${leg}: box at y ${b.y}`);
    assert.equal(c1.y, G, `leg ${leg}: c1 at y ${c1.y}`);
    assert.equal(c2.y, G, `leg ${leg}: c2 at y ${c2.y}`);
  }
});
