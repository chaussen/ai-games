// T25 hardening: every SPEC 14.1 row refuses a broken copy of testbed; P2 levels gain nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLevel, LevelError } from '../../src/shared/level.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../../levels/${name}.json`, import.meta.url), 'utf8'));

const rows = [
  ['bottom', (d) => { d.bottom = 'lava'; }],
  ['key', (d) => { delete d.key; }],
  ['door', (d) => { delete d.door; }],
  ['key', (d) => { d.key.x = 1.5; }],
  ['key', (d) => { d.key.w = 0; }],
  ['key', (d) => { d.key.x = 3180; }],
  ['key', (d) => { d.key = null; }],
  ['key', (d) => { d.key.y = 1680; }],
  ['door', (d) => { d.door.h = -5; }],
  ['door', (d) => { d.door.y = 1750; }],
  ['door', (d) => { d.door = { x: 2650, y: 1300, w: 100, h: 200 }; }],
  ['door', (d) => { d.door = 'x'; }],
  ['spawn', (d) => { d.solids = d.solids.filter((s) => s.id !== 'floorL'); }],
];

test('testbed broken one way per 14.1 row is refused with that row\'s word', () => {
  parseLevel(read('testbed'));
  for (const [word, mutate] of rows) {
    const data = read('testbed');
    mutate(data);
    assert.throws(() => parseLevel(data), (e) => e instanceof LevelError && e.message.includes(word), `row "${word}": ${mutate}`);
  }
});

test('parseLevel(playground) deep-equals the file', () => {
  const data = read('playground');
  assert.deepEqual(parseLevel(data), data);
  const level = parseLevel(data);
  for (const k of ['bottom', 'key', 'door']) assert.equal(k in level, false);
});
