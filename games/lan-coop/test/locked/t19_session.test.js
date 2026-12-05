// LOCKED. T19: which player controls which character.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { createSession, join, leave, setInput, requestReset, tickSession, listPlayers } from '../../src/server/session.js';
import { makeLevel, assertSane, ch, GROUND } from './helpers.js';

const level = () => parseLevel(makeLevel({ chars: [[100, GROUND], [400, GROUND]] }));
const R = { left: false, right: true, jump: false };
const J = { left: false, right: false, jump: true };
const NONE = { left: false, right: false, jump: false };
const ids = (s) => s.world.chars.map((c) => c.id);
const ticks = (s, n) => { for (let i = 0; i < n; i++) { tickSession(s); assertSane(s.world); } };

test('a new session already has the minimum number of characters, unowned', () => {
  const s = createSession(level());
  assert.deepEqual(ids(s), ['c1', 'c2']);
  assert.deepEqual(listPlayers(s), []);
});

test('players take free characters first, then new ones appear, up to the maximum', () => {
  const s = createSession(level());
  assert.deepEqual(['p', 'q'].map((p) => join(s, p)), ['c1', 'c2']);
  assert.deepEqual(ids(s), ['c1', 'c2']);
  assert.equal(join(s, 'r'), 'c3');
  assert.equal(join(s, 's'), 'c4');
  assert.deepEqual(ids(s), ['c1', 'c2', 'c3', 'c4']);
  assert.equal(join(s, 't'), null);
  assert.deepEqual(listPlayers(s), ['c1', 'c2', 'c3', 'c4']);
});

test('joining twice gives the same character', () => {
  const s = createSession(level());
  assert.equal(join(s, 'p'), 'c1');
  assert.equal(join(s, 'p'), 'c1');
  assert.deepEqual(listPlayers(s), ['c1']);
});

test('each player moves only their own character', () => {
  const s = createSession(level());
  join(s, 'p');
  join(s, 'q');
  setInput(s, 'q', R);
  ticks(s, 5);
  assert.deepEqual(s.world.chars.map((c) => c.x), [100, 450]);
  setInput(s, 'nobody', R);
  ticks(s, 5);
  assert.deepEqual(s.world.chars.map((c) => c.x), [100, 500]);
});

test('a quick tap between two ticks is not lost', () => {
  const s = createSession(level());
  join(s, 'p');
  setInput(s, 'p', J);
  setInput(s, 'p', NONE);
  const shot = tickSession(s);
  assert.ok(shot.chars[0].y < GROUND);
  assert.equal(shot.tick, 1);
});

test('tickSession returns a snapshot', () => {
  const s = createSession(level());
  const shot = tickSession(s);
  assert.deepEqual(Object.keys(shot).filter((k) => !['finished', 'key', 'out'].includes(k)).sort(), ['boxes', 'chars', 'plates', 'platforms', 'tick']); // P3 keys: t25
});

test('leaving above the minimum removes the character', () => {
  const s = createSession(level());
  ['p', 'q', 'r'].forEach((p) => join(s, p));
  leave(s, 'p');
  assert.deepEqual(ids(s), ['c2', 'c3']);
  assert.deepEqual(listPlayers(s), ['c2', 'c3']);
  assert.equal(join(s, 'x'), 'c1');
});

test('leaving at the minimum keeps the character, standing still, for the next player', () => {
  const s = createSession(level());
  join(s, 'p');
  join(s, 'q');
  setInput(s, 'q', R);
  ticks(s, 5);
  leave(s, 'q');
  const x = ch(s.world, 'c2').x;
  ticks(s, 20);
  assert.equal(ch(s.world, 'c2').x, x, 'no stuck keys');
  assert.deepEqual(ids(s), ['c1', 'c2']);
  assert.equal(join(s, 'r'), 'c2');
});

test('leaving twice, or without joining, does nothing', () => {
  const s = createSession(level());
  join(s, 'p');
  leave(s, 'nobody');
  leave(s, 'p');
  leave(s, 'p');
  assert.deepEqual(ids(s), ['c1', 'c2']);
});

test('removing a character from the middle of a stack lets the others fall cleanly', () => {
  const s = createSession(level());
  ['p', 'q', 'r', 's'].forEach((p) => join(s, p));
  s.world.chars.forEach((c, i) => Object.assign(c, { x: 1000, y: GROUND - 100 * i }));
  ticks(s, 2);
  assert.equal(join(s, 'fifth'), null);
  leave(s, 'q');
  ticks(s, 60);
  assert.deepEqual(s.world.chars.map((c) => [c.id, c.y]), [['c1', GROUND], ['c3', GROUND - 100], ['c4', GROUND - 200]]);
});

test('a new player never appears inside someone standing on the spawn', () => {
  const s = createSession(level());
  join(s, 'p');
  join(s, 'q');
  Object.assign(ch(s.world, 'c1'), { x: s.level.spawns[2].x, y: s.level.spawns[2].y });
  join(s, 'r');
  assertSane(s.world);
});

test('reset happens on the next tick and keeps everyone', () => {
  const s = createSession(level());
  ['p', 'q', 'r'].forEach((p) => join(s, p));
  setInput(s, 'p', R);
  ticks(s, 30);
  setInput(s, 'p', NONE);
  tickSession(s);
  requestReset(s);
  assert.notEqual(ch(s.world, 'c1').x, 100);
  const shot = tickSession(s);
  assert.equal(shot.tick, 1);
  assert.equal(shot.chars[0].x, 100);
  assert.deepEqual(ids(s), ['c1', 'c2', 'c3']);
  assert.deepEqual(listPlayers(s), ['c1', 'c2', 'c3']);
  setInput(s, 'p', R);
  assert.equal(tickSession(s).chars[0].x, 110);
});
