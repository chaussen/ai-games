// Hardening for T12: one test per row of the example table in docs/SPEC.md section 6.5 (lines 210-222).
// Every row runs in both directions (right-going and left-going) and with the character ids in reverse order.

import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, box, run, GROUND, R, L } from '../../test/locked/helpers.js';

const G = GROUND;
const X0 = 1000; // the line sits clear of the padded falling spawns (x = 100, 300, 500, 700)

/** A heavy box is 200 wide and 120 high, resting on the floor. */
function heavyBox(id, x) {
  return box(id, x, G - 20, 2, 200, 120);
}

/** One table row as items left to right: k = char | box | heavy, walk = same | op | idle. */
function line(items, dir, reversedIds) {
  const width = items.map((it) => (it.k === 'heavy' ? 200 : 100));
  let total = 0;
  for (const w of width) total += w;
  const local = [];
  let acc = 0;
  for (const w of width) { local.push(acc); acc += w; }
  const xAt = (i) => X0 + (dir === 1 ? local[i] : total - local[i] - width[i]);

  const n = items.filter((it) => it.k === 'char').length;
  const chars = new Array(n);
  const boxes = [];
  const bodies = [];
  let ci = 0;
  let bi = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.k === 'char') {
      const num = reversedIds ? n - ci : ci + 1;
      chars[num - 1] = [xAt(i), G];
      ci++;
    } else {
      const id = it.k === 'heavy' ? 'h' : 'b' + (bi++ + 1);
      const b = it.k === 'heavy' ? heavyBox(id, xAt(i)) : box(id, xAt(i), G);
      boxes.push(b);
      bodies.push({ id, x: xAt(i) });
    }
  }
  const world = makeWorld({ chars, boxes });
  const inputs = {};
  for (let i = 0, j = 0; i < items.length; i++) {
    if (items[i].k !== 'char') continue;
    const id = reversedIds ? 'c' + (n - j) : 'c' + (j + 1);
    j++;
    const w = items[i].walk;
    if (w === 'same') inputs[id] = dir === 1 ? R : L;
    if (w === 'op') inputs[id] = dir === 1 ? L : R;
  }
  for (const c of world.chars) bodies.push({ id: c.id, x: c.x });
  return { world, inputs, bodies };
}

/** Row 11: two walkers stacked on each other, both touching the heavy box. */
function stacked(dir, reversedIds) {
  const xChar = dir === 1 ? X0 : X0 + 200;
  const xHeavy = dir === 1 ? X0 + 100 : X0;
  const chars = reversedIds
    ? [[xChar, G - 100], [xChar, G]]
    : [[xChar, G], [xChar, G - 100]];
  const world = makeWorld({ chars, boxes: [heavyBox('h', xHeavy)] });
  const inputs = {};
  for (const c of world.chars) inputs[c.id] = dir === 1 ? R : L;
  const bodies = world.chars.map((c) => ({ id: c.id, x: c.x }));
  bodies.push({ id: 'h', x: xHeavy });
  return { world, inputs, bodies };
}

/** A body by id, whether it is a character or a box. */
function body(world, id) {
  for (const c of world.chars) if (c.id === id) return c;
  for (const b of world.boxes) if (b.id === id) return b;
  return null;
}

function expect(name, row, moves) {
  for (const dir of [1, -1]) {
    for (const rev of [false, true]) {
      const label = `${name} ${dir === 1 ? 'right' : 'left'} ids ${rev ? 'reversed' : 'forward'}`;
      test(label, () => {
        const { world, inputs, bodies } = row(dir, rev);
        run(world, 1, inputs);
        const want = moves ? 10 * dir : 0;
        for (const b of bodies) {
          const b2 = body(world, b.id);
          assert.notEqual(b2, null, label + ': ' + b.id + ' missing');
          assert.strictEqual(b2.x - b.x, want, label + ': ' + b.id + ' moved the wrong way');
        }
      });
    }
  }
}

const CH = (walk) => ({ k: 'char', walk });
const BX = () => ({ k: 'box', walk: 0 });
const HV = () => ({ k: 'heavy', walk: 0 });

expect('W-> box(1)', (d, r) => line([CH('same'), BX()], d, r), true);
expect('W-> idle', (d, r) => line([CH('same'), CH('idle')], d, r), true);
expect('W-> box(1) box(1)', (d, r) => line([CH('same'), BX(), BX()], d, r), false);
expect('W-> W-> box(1) box(1)', (d, r) => line([CH('same'), CH('same'), BX(), BX()], d, r), true);
expect('W-> heavy(2)', (d, r) => line([CH('same'), HV()], d, r), false);
expect('W-> W-> heavy(2)', (d, r) => line([CH('same'), CH('same'), HV()], d, r), true);
expect('W-> <-W', (d, r) => line([CH('same'), CH('op')], d, r), false);
expect('W-> W-> <-W', (d, r) => line([CH('same'), CH('same'), CH('op')], d, r), true);
expect('W-> W-> heavy(2) <-W', (d, r) => line([CH('same'), CH('same'), HV(), CH('op')], d, r), false);
expect('W-> heavy(2) <-W', (d, r) => line([CH('same'), HV(), CH('op')], d, r), false);
expect('stacked both touch heavy(2)', stacked, true);
