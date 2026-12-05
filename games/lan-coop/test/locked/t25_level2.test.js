// LOCKED. T25: level format v2 (bottom, key, door) and the new world fields. SPEC §14.1, §14.2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLevel, LevelError } from '../../src/shared/level.js';
import { createWorld, snapshot, addCharacter, removeCharacter, resetWorld, allCharIds } from '../../src/shared/sim.js';
import { makeLevel, rect, box, pitFloor, GROUND } from './helpers.js';

const KEY = { x: 1000, y: 1300, w: 60, h: 60 };
const DOOR = { x: 2800, y: 1400, w: 200, h: 200 };
const v2 = (extra = {}) => makeLevel({ chars: [[100, GROUND], [300, GROUND]], bottom: 'open', key: { ...KEY }, door: { ...DOOR }, ...extra });
const readLevel = (name) => JSON.parse(readFileSync(new URL(`../../levels/${name}.json`, import.meta.url), 'utf8'));

function rejects(data, word) {
  assert.throws(() => parseLevel(data), (error) => error instanceof LevelError && error.message.includes(word), `expected a LevelError mentioning "${word}"`);
}

test('format: bottom, key and door are accepted and copied', () => {
  const data = v2();
  const level = parseLevel(data);
  assert.equal(level.bottom, 'open');
  assert.deepEqual(level.key, KEY);
  assert.deepEqual(level.door, DOOR);
  data.key.x = 5;
  assert.equal(level.key.x, 1000, 'parseLevel must return a deep copy');
  assert.equal(parseLevel(makeLevel({ bottom: 'ground' })).bottom, 'ground');
});

test('format: a P2 level gets no new fields', () => {
  const data = makeLevel({ chars: [[100, GROUND], [300, GROUND]] });
  assert.deepEqual(parseLevel(data), data);
});

test('format: bad bottom, half a key-and-door pair, broken rects', () => {
  rejects(v2({ bottom: 'lava' }), 'bottom');
  rejects(v2({ door: undefined }), 'door');
  rejects(v2({ key: undefined }), 'key');
  rejects(v2({ key: { ...KEY, x: 10.5 } }), 'key');
  rejects(v2({ door: { ...DOOR, w: 0 } }), 'door');
  rejects(v2({ key: { ...KEY, y: -1 } }), 'key');
  rejects(v2({ door: { ...DOOR, x: 3100 } }), 'door');
  rejects(v2({ key: null }), 'key');
});

test('format: key and door may not sit inside a solid or a platform', () => {
  rejects(v2({ key: { x: 1000, y: 1650, w: 60, h: 60 } }), 'key');
  rejects(v2({ solids: [rect('wall', 2900, 1000, 100, 200)], door: { x: 2850, y: 1100, w: 200, h: 200 } }), 'door');
  const platform = { id: 'lift', w: 200, h: 40, from: { x: 2000, y: 1660 }, to: { x: 2000, y: 1200 }, speed: 4, plates: [] };
  rejects(v2({ platforms: [platform], door: { x: 2050, y: 1500, w: 100, h: 200 } }), 'door');
  // key and door may overlap boxes, spawns and each other
  parseLevel(v2({ boxes: [box('b', 1000, 1600)], key: { x: 1000, y: 1550, w: 60, h: 60 }, door: { x: 950, y: 1500, w: 200, h: 200 } }));
});

test('format: with an open bottom every spawn needs a solid below it', () => {
  rejects(v2({ floor: false, solids: [rect('right', 1000, 1700, 2200, 100)] }), 'spawn');
  parseLevel(v2({ floor: false, solids: pitFloor(1400, 1700) }));
  // a ground bottom needs no solid below the spawns
  parseLevel(makeLevel({ floor: false, chars: [[100, 0]] }));
});

test('world: new fields at creation', () => {
  const world = createWorld(parseLevel(v2()));
  assert.deepEqual(world.out, []);
  assert.deepEqual(world.key, { ...KEY, carrier: null });
  assert.equal(world.finished, false);
  const plain = createWorld(parseLevel(makeLevel()));
  assert.equal(plain.key, null);
  assert.deepEqual(plain.out, []);
  assert.equal(plain.finished, false);
});

test('world: the key is a copy, never the level object', () => {
  const level = parseLevel(v2());
  const world = createWorld(level);
  world.key.x = 7;
  assert.equal(level.key.x, 1000);
  assert.equal(createWorld(level).key.x, 1000);
});

test('snapshot: exactly the P3 keys, as copies', () => {
  const world = createWorld(parseLevel(v2()));
  const shot = snapshot(world);
  assert.deepEqual(Object.keys(shot).sort(), ['boxes', 'chars', 'finished', 'key', 'out', 'plates', 'platforms', 'tick']);
  assert.deepEqual(shot.key, { ...KEY, carrier: null });
  assert.deepEqual(shot.out, []);
  assert.equal(shot.finished, false);
  shot.key.carrier = 'c1';
  assert.equal(world.key.carrier, null);
  assert.equal(snapshot(createWorld(parseLevel(makeLevel()))).key, null);
});

test('ids: allCharIds lists characters in play, sorted by number', () => {
  const level = parseLevel(makeLevel({ chars: [[100, GROUND], [300, GROUND]] }));
  const world = createWorld(level, { ids: ['c2', 'c1'] });
  assert.deepEqual(allCharIds(world), ['c1', 'c2']);
  addCharacter(world, 'c4');
  assert.deepEqual(allCharIds(world), ['c1', 'c2', 'c4']);
  assert.equal(removeCharacter(world, 'c2'), true);
  assert.deepEqual(allCharIds(world), ['c1', 'c4']);
  assert.deepEqual(resetWorld(world).chars.map((c) => c.id), ['c1', 'c4']);
});

test('levels: testbed is a valid P3 level; the playground has no goal', () => {
  const testbed = parseLevel(readLevel('testbed'));
  assert.equal(testbed.bottom, 'open');
  assert.ok(testbed.key && testbed.door);
  assert.deepEqual([testbed.minCharacters, testbed.maxCharacters], [2, 4]);
  const playground = parseLevel(readLevel('playground'));
  assert.equal(playground.key, undefined);
  assert.equal(createWorld(playground).key, null);
});
