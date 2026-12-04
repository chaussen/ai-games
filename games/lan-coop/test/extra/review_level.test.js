// Review (gate P2): malformed levels must fail with LevelError, never a raw TypeError, and never load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLevel, LevelError } from '../../src/shared/level.js';

const good = JSON.parse(readFileSync(new URL('../../levels/playground.json', import.meta.url), 'utf8'));
const bad = (change) => { const d = structuredClone(good); change(d); return d; };

test('malformed levels throw LevelError naming the problem', () => {
  const cases = [
    [(d) => { d.spawns[0].x = '150'; }, 'spawn'],
    [(d) => { d.spawns[1] = null; }, 'spawn'],
    [(d) => { d.width = 3200.5; }, 'level'],
    [(d) => { delete d.height; }, 'level'],
    [(d) => { delete d.platforms[0].from; }, 'lift1'],
    [(d) => { d.platforms[0].to = null; }, 'lift1'],
    [(d) => { delete d.platforms[0].plates; }, 'lift1'],
    [(d) => { d.boxes[0] = null; }, 'level'],
  ];
  for (const [change, word] of cases) {
    assert.throws(() => parseLevel(bad(change)), (e) => e instanceof LevelError && e.message.includes(word));
  }
  assert.doesNotThrow(() => parseLevel(good));
});
