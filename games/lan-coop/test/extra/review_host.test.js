// Review (gate P2): host failure paths. A join that finds no room must say "full", not throw out of a
// socket handler; npm start must name the real reason it could not start.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseLevel } from '../../src/shared/level.js';
import { createSession, join, tickSession, listPlayers } from '../../src/server/session.js';

test('join returns null (full) when addCharacter finds no free place', () => {
  // One-row level: every spawn is the same square, so a second character has nowhere to go.
  const level = parseLevel({
    name: 'tiny', width: 400, height: 100, minCharacters: 1, maxCharacters: 3,
    spawns: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
    solids: [], boxes: [], plates: [], platforms: [],
  });
  const session = createSession(level);
  assert.equal(join(session, 'a'), 'c1');
  assert.equal(join(session, 'b'), null);
  assert.deepEqual(listPlayers(session), ['c1']);
  assert.doesNotThrow(() => tickSession(session));
});

test('npm start with a bad PORT names the problem instead of "already in use"', () => {
  const cwd = fileURLToPath(new URL('../../', import.meta.url));
  const run = spawnSync(process.execPath, ['src/server/server.js'], { cwd, env: { ...process.env, PORT: 'abc' }, encoding: 'utf8', timeout: 10000 });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /PORT must be a whole number/);
  assert.doesNotMatch(run.stderr, /already in use/);
});
