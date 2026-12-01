// LOCKED. T12: push strength adds up along the line (design rules P-3 and P-4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, makeLevel, ch, bx, box, rect, run, R, L, GROUND, assertMirrors, randomInputs, seedCount } from './helpers.js';

const UP1 = GROUND - 100;
const heavy = (id, x) => box(id, x, GROUND + 100 - 120, 2, 200, 120);
const xs = (world, ids) => ids.map((id) => (world.chars.find((c) => c.id === id) ?? bx(world, id)).x);
const both = (a, b) => ({ [a]: R, [b]: R });

test('two walkers in a line push a heavy box, whatever their id order', () => {
  for (const chars of [[[500, GROUND], [600, GROUND]], [[600, GROUND], [500, GROUND]]]) {
    const world = makeWorld({ chars, boxes: [heavy('h', 800)] });
    run(world, 30, both('c1', 'c2'));
    assert.equal(bx(world, 'h').x, 1000);
    assert.deepEqual(world.chars.map((c) => c.x).sort((a, b) => a - b), [800, 900]);
  }
});

test('the heavy box waits until the second walker arrives', () => {
  const world = makeWorld({ chars: [[600, GROUND], [200, GROUND]], boxes: [heavy('h', 700)] });
  run(world, 20, both('c1', 'c2'));
  assert.deepEqual(xs(world, ['c2', 'c1', 'h']), [400, 600, 700]);
  run(world, 20, both('c1', 'c2'));
  assert.deepEqual(xs(world, ['c2', 'c1', 'h']), [600, 700, 800]);
});

test('if one helper stops walking, the heavy box stops', () => {
  const world = makeWorld({ chars: [[500, GROUND], [600, GROUND]], boxes: [heavy('h', 700)] });
  run(world, 10, both('c1', 'c2'));
  const before = xs(world, ['c1', 'c2', 'h']);
  run(world, 20, { c2: R });
  assert.deepEqual(xs(world, ['c1', 'c2', 'h']), before);
});

test('two walkers stacked on each other and both touching it also count', () => {
  const world = makeWorld({ chars: [[600, GROUND], [600, UP1]], boxes: [heavy('h', 700)] });
  run(world, 20, both('c1', 'c2'));
  assert.deepEqual(xs(world, ['c1', 'c2', 'h']), [800, 800, 900]);
});

const cases = [
  ['two walkers push two light boxes', [[500, GROUND], [600, GROUND]], [box('a', 700, 1600), box('b', 800, 1600)], both('c1', 'c2'), [600, 700, 800, 900]],
  ['two walkers cannot push a heavy and a light box', [[500, GROUND], [600, GROUND]], [heavy('a', 700), box('b', 900, 1600)], both('c1', 'c2'), [500, 600, 700, 900]],
];
for (const [name, chars, boxes, inputs, expected] of cases) {
  test(name, () => {
    const world = makeWorld({ chars, boxes });
    run(world, 10, inputs);
    assert.deepEqual(xs(world, ['c1', 'c2', 'a', 'b']), expected);
  });
}

test('three walkers push a heavy and a light box', () => {
  const world = makeWorld({ chars: [[400, GROUND], [500, GROUND], [600, GROUND]], boxes: [heavy('h', 700), box('b', 900, 1600)] });
  run(world, 10, { c1: R, c2: R, c3: R });
  assert.deepEqual(xs(world, ['c1', 'c2', 'c3', 'h', 'b']), [500, 600, 700, 800, 1000]);
});

test('two walkers push two standing characters', () => {
  const world = makeWorld({ chars: [[500, GROUND], [600, GROUND], [700, GROUND], [800, GROUND]] });
  run(world, 10, both('c1', 'c2'));
  assert.deepEqual(world.chars.map((c) => c.x), [600, 700, 800, 900]);
});

test('two pushers beat one opponent, whatever the id order', () => {
  const a = makeWorld({ chars: [[500, GROUND], [600, GROUND], [700, GROUND]] });
  run(a, 10, { c1: R, c2: R, c3: L });
  assert.deepEqual(a.chars.map((c) => c.x), [600, 700, 800]);
  const b = makeWorld({ chars: [[700, GROUND], [500, GROUND], [600, GROUND]] });
  run(b, 10, { c1: L, c2: R, c3: R });
  assert.deepEqual(b.chars.map((c) => c.x), [800, 600, 700]);
});

test('walkers on both sides of a heavy box get nowhere', () => {
  const world = makeWorld({ chars: [[600, GROUND], [900, GROUND]], boxes: [heavy('h', 700)] });
  run(world, 40, { c1: R, c2: L });
  assert.deepEqual(xs(world, ['c1', 'h', 'c2']), [600, 700, 900]);
});

test('two pushers with a heavy box cannot beat an opponent behind it', () => {
  const world = makeWorld({ chars: [[500, GROUND], [600, GROUND], [900, GROUND]], boxes: [heavy('h', 700)] });
  run(world, 40, { c1: R, c2: R, c3: L });
  assert.deepEqual(xs(world, ['c1', 'c2', 'h', 'c3']), [500, 600, 700, 900]);
});

test('a rider on a heavy box adds no weight and rides along', () => {
  const world = makeWorld({ chars: [[500, GROUND], [600, GROUND], [750, GROUND - 120]], boxes: [heavy('h', 700)] });
  run(world, 10, both('c1', 'c2'));
  assert.deepEqual(xs(world, ['h', 'c3']), [800, 850]);
});

test('pushing a heavy box stops flush at a wall', () => {
  const world = makeWorld({ solids: [rect('wall', 1055, 1500, 100, 200)], chars: [[500, GROUND], [600, GROUND]], boxes: [heavy('h', 700)] });
  run(world, 60, both('c1', 'c2'));
  assert.deepEqual(xs(world, ['c1', 'c2', 'h']), [655, 755, 855]);
});

test('a stuck follower does not freeze the character in front', () => {
  for (const chars of [[[600, GROUND], [700, 1550]], [[700, 1550], [600, GROUND]]]) {
    const world = makeWorld({ solids: [rect('step', 700, 1650, 100, 50)], chars });
    const [rear, front] = chars[0][0] === 600 ? ['c1', 'c2'] : ['c2', 'c1'];
    run(world, 5, both('c1', 'c2'));
    assert.equal(ch(world, front).x, 750, 'front walks on');
    assert.equal(ch(world, rear).x, 600, 'rear is held by the step');
  }
});

test('one character alone can never move a heavy box (random play)', () => {
  for (let seed = 1; seed <= seedCount(10); seed++) {
    const world = makeWorld({ width: 1600, chars: [[300, GROUND]], boxes: [heavy('h', 700)] });
    const frames = randomInputs(seed, ['c1'], 900);
    run(world, frames.length, (i) => frames[i]);
    assert.equal(bx(world, 'h').x, 700, `seed ${seed}`);
  }
});

const data = makeLevel({
  width: 2000,
  chars: [[500, GROUND], [800, GROUND], [1100, GROUND], [1400, GROUND]],
  solids: [rect('step', 1700, 1600, 150, 100)],
  boxes: [box('a', 300, 1600), box('b', 950, 1600), heavy('h', 1200)],
});

test('pushing is the same left and right (random mirrored play)', () => {
  for (let seed = 1; seed <= seedCount(10); seed++) assertMirrors(data, randomInputs(seed, ['c1', 'c2', 'c3', 'c4'], 900), `seed ${seed}`);
});
