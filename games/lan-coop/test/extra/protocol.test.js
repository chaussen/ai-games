// T18 hardening: 20000 random strings stitched from pieces of real messages.
// The parser must never throw, never accept an unknown kind, never leak a field
// it did not list, and what it accepts must re-parse to itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseClientMessage } from '../../src/server/protocol.js';
import { prng } from '../../test/locked/helpers.js';
import { MAX_MESSAGE_CHARS } from '../../src/shared/constants.js';

const pieces = [
  '{"t":"reset"}', '{"t":"input"', ',"left":true', ',"right":false', ',"jump":true', '}',
  '{"t":"hello"', ',"v":1', ',"v":-7', '{"t":"ping"', ',"id":12.5', ',"id":1e999', ',"id":null',
  '"__proto__"', '"constructor"', '"toString"', 'true', 'false', 'null', '5', '1.5', '"x"',
  '[', ']', '{', '}', ':', ',', '"', '\\', ' ', '\u0000', 'é', '1e2', '-0', '{"t":"__proto__"}',
  '{"t":"reset"', 'pad', '" "', '{"t":"input","left":true,"right":true,"jump":true}',
];

const allowed = {
  hello: ['t', 'v'],
  input: ['t', 'left', 'right', 'jump'],
  reset: ['t'],
  ping: ['t', 'id'],
};

test('20000 piece-stitched junk strings never throw and never leak fields', () => {
  const random = prng(2018);
  let accepted = 0;
  for (let i = 0; i < 20000; i++) {
    const parts = Math.floor(random() * 7);
    let raw = '';
    for (let j = 0; j < parts; j++) raw += pieces[Math.floor(random() * pieces.length)];
    assert.doesNotThrow(() => parseClientMessage(raw), `pieces run ${i}: ${raw}`);
    const parsed = parseClientMessage(raw);
    if (parsed === null) continue;
    accepted += 1;
    assert.ok(allowed[parsed.t] !== undefined, `pieces run ${i}: accepted unknown kind ${parsed.t}`);
    for (const key of Object.keys(parsed)) {
      assert.ok(allowed[parsed.t].includes(key), `pieces run ${i}: leaked field ${key} of ${parsed.t}`);
    }
    assert.ok(raw.length <= MAX_MESSAGE_CHARS, `pieces run ${i}: accepted ${raw.length} chars`);
    assert.deepEqual(parseClientMessage(JSON.stringify(parsed)), parsed, `pieces run ${i}: not stable on re-parse`);
  }
  assert.ok(accepted > 0, 'no stitched string was ever accepted, so the shape checks ran never');
});
