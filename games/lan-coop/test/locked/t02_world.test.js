// LOCKED. T02: level validation and world creation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, LevelError } from '../../src/shared/level.js';
import { createWorld, addCharacter, removeCharacter, resetWorld, snapshot } from '../../src/shared/sim.js';
import { makeLevel, box, rect, GROUND, ch, bx, pf, plate, assertSane } from './helpers.js';

const lift = { id: 'lift', w: 300, h: 40, from: { x: 2000, y: 1660 }, to: { x: 2000, y: 1200 }, speed: 4, plates: ['a'] };
const full = () => structuredClone(makeLevel({
  chars: [[100, GROUND], [300, 400]],
  boxes: [box('b1', 600, 1600), box('h1', 900, 1580, 2, 200, 120)],
  plates: [rect('a', 1400, 1690, 120, 10)],
  platforms: [lift],
}));

test('parseLevel accepts a valid level and returns an independent copy', () => {
  const data = full();
  const level = parseLevel(data);
  assert.deepEqual(level, data);
  level.boxes[0].x = 5;
  assert.equal(data.boxes[0].x, 600);
});

const bad = [
  ['not an object', () => null, /level/i],
  ['non-integer position', (d) => { d.boxes[0].x = 600.5; }, /b1/],
  ['zero width', (d) => { d.boxes[0].w = 0; }, /b1/],
  ['duplicate id', (d) => { d.boxes[1].id = 'b1'; }, /b1/],
  ['reserved character id', (d) => { d.boxes[0].id = 'c1'; }, /c1/],
  ['too few spawns', (d) => { d.spawns = d.spawns.slice(0, 2); }, /spawn/i],
  ['minimum above maximum', (d) => { d.minCharacters = 5; }, /minCharacters/],
  ['minimum below 1', (d) => { d.minCharacters = 0; }, /minCharacters/],
  ['box inside a solid', (d) => { d.boxes[0].y = 1650; }, /b1/],
  ['boxes inside each other', (d) => { d.boxes[1].x = 650; d.boxes[1].y = 1580; }, /b1|h1/],
  ['spawn inside a solid', (d) => { d.spawns[0].y = 1650; }, /spawn/i],
  ['outside the world', (d) => { d.boxes[0].x = 3150; }, /b1/],
  ['box weight 0', (d) => { d.boxes[0].weight = 0; }, /b1/],
  ['platform with unknown plate', (d) => { d.platforms[0].plates = ['zzz']; }, /zzz/],
  ['platform moving on two axes', (d) => { d.platforms[0].to = { x: 2100, y: 1200 }; }, /lift/],
  ['platform speed 0', (d) => { d.platforms[0].speed = 0; }, /lift/],
  ['platform ending outside the world', (d) => { d.platforms[0].to = { x: 2000, y: -4 }; }, /lift/],
];
for (const [name, damage, message] of bad) {
  test(`parseLevel rejects: ${name}`, () => {
    let data = full();
    if (name === 'not an object') data = null; else damage(data);
    assert.throws(() => parseLevel(data), (error) => error instanceof LevelError && message.test(error.message));
  });
}

test('createWorld places the minimum number of characters at their spawns', () => {
  const world = createWorld(parseLevel(full()));
  assert.equal(world.tick, 0);
  assert.deepEqual(world.chars.map((c) => c.id), ['c1', 'c2']);
  assert.deepEqual([ch(world, 'c1').x, ch(world, 'c1').y, ch(world, 'c1').w, ch(world, 'c1').h, ch(world, 'c1').vy], [100, GROUND, 100, 100, 0]);
  assert.equal(ch(world, 'c1').grounded, true);
  assert.equal(ch(world, 'c2').grounded, false);
  assert.equal(bx(world, 'h1').weight, 2);
  assert.deepEqual([pf(world, 'lift').x, pf(world, 'lift').y], [2000, 1660]);
  assert.equal(plate(world, 'a').pressed, false);
  assertSane(world);
});

test('createWorld accepts chosen character ids and keeps numeric order', () => {
  const level = parseLevel(full());
  const world = createWorld(level, { ids: ['c3', 'c1'] });
  assert.deepEqual(world.chars.map((c) => c.id), ['c1', 'c3']);
  assert.equal(ch(world, 'c3').x, level.spawns[2].x);
  assert.throws(() => createWorld(level, { ids: ['c1', 'c2', 'c3', 'c4', 'c5'] }));
  assert.throws(() => createWorld(level, { ids: ['c1', 'c1'] }));
  assert.throws(() => createWorld(level, { ids: ['bob'] }));
});

test('addCharacter uses the spawn that matches its number', () => {
  const level = parseLevel(full());
  const world = createWorld(level, { ids: ['c1', 'c3'] });
  const added = addCharacter(world, 'c2');
  assert.equal(added.id, 'c2');
  assert.deepEqual([added.x, added.y], [level.spawns[1].x, level.spawns[1].y]);
  assert.deepEqual(world.chars.map((c) => c.id), ['c1', 'c2', 'c3']);
  assert.throws(() => addCharacter(world, 'c2'));
  addCharacter(world, 'c4');
  assert.throws(() => addCharacter(world, 'c5'));
});

test('addCharacter uses another spawn when there is no room above its own', () => {
  const level = parseLevel(makeLevel({ chars: [[100, GROUND], [900, GROUND]] }));
  assert.equal(level.spawns[2].y, 0, 'this test needs a spawn at the top of the world');
  const world = createWorld(level);
  ch(world, 'c1').x = level.spawns[2].x;
  ch(world, 'c1').y = level.spawns[2].y;
  const added = addCharacter(world, 'c3');
  assert.deepEqual([added.x, added.y], [level.spawns[0].x, level.spawns[0].y]);
  assertSane(world);
});

test('addCharacter on an occupied floor spawn appears on top', () => {
  const data = makeLevel({ chars: [[100, GROUND]] });
  data.spawns[1] = { x: 100, y: GROUND };
  const world = createWorld(parseLevel(data));
  const added = addCharacter(world, 'c2');
  assert.deepEqual([added.x, added.y], [100, GROUND - 100]);
  assertSane(world);
});

test('removeCharacter removes only that character', () => {
  const world = createWorld(parseLevel(full()));
  assert.equal(removeCharacter(world, 'c1'), true);
  assert.deepEqual(world.chars.map((c) => c.id), ['c2']);
  assert.equal(removeCharacter(world, 'c9'), false);
});

test('resetWorld gives a fresh world with the same characters', () => {
  const level = parseLevel(full());
  const world = createWorld(level, { ids: ['c1', 'c3'] });
  ch(world, 'c1').x = 2500;
  bx(world, 'b1').x = 2700;
  world.tick = 99;
  const fresh = resetWorld(world);
  assert.notEqual(fresh, world);
  assert.equal(fresh.tick, 0);
  assert.deepEqual(fresh.chars.map((c) => c.id), ['c1', 'c3']);
  assert.equal(ch(fresh, 'c1').x, 100);
  assert.equal(bx(fresh, 'b1').x, 600);
  assert.equal(level.boxes[0].x, 600, 'the level data must never change');
});

test('snapshot is plain data that cannot change the world', () => {
  const world = createWorld(parseLevel(full()));
  const shot = snapshot(world);
  assert.deepEqual(JSON.parse(JSON.stringify(shot)), shot);
  assert.deepEqual(Object.keys(shot).filter((k) => !['finished', 'key', 'out'].includes(k)).sort(), ['boxes', 'chars', 'plates', 'platforms', 'tick']); // P3 keys: t25
  assert.deepEqual(shot.chars[0], { id: 'c1', x: 100, y: GROUND, w: 100, h: 100, grounded: true });
  assert.deepEqual(shot.boxes[0], { id: 'b1', x: 600, y: 1600, w: 100, h: 100, weight: 1 });
  assert.deepEqual(shot.platforms[0], { id: 'lift', x: 2000, y: 1660, w: 300, h: 40 });
  assert.deepEqual(shot.plates[0], { id: 'a', x: 1400, y: 1690, w: 120, h: 10, pressed: false });
  shot.chars[0].x = 9;
  assert.equal(world.chars[0].x, 100);
});
