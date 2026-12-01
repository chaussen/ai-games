// T02 hardening: bad input throws LevelError, never a TypeError. And playground parses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, LevelError } from '../../src/shared/level.js';
import { readFileSync } from 'node:fs';

test('parseLevel on junk throws LevelError, not TypeError', () => {
  const bad = [null, 5, {}, { boxes: 'x' }];
  for (const input of bad) {
    try {
      parseLevel(input);
      assert.fail(`no throw for ${JSON.stringify(input)}`);
    } catch (error) {
      assert.ok(error instanceof LevelError, `wrong error type for ${JSON.stringify(input)}`);
    }
  }
});

test('parseLevel of levels/playground.json succeeds', () => {
  const text = readFileSync(new URL('../../levels/playground.json', import.meta.url), 'utf8');
  const level = parseLevel(JSON.parse(text));
  assert.equal(level.name, 'playground');
  assert.equal(level.boxes.length, 3);
  assert.equal(level.platforms.length, 1);
});
