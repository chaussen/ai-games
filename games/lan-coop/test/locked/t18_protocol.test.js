// LOCKED. T18: messages from players. The host must never trust them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MESSAGE_CHARS, PROTOCOL_VERSION } from '../../src/shared/constants.js';
import { parseClientMessage } from '../../src/server/protocol.js';
import { prng, seedCount } from './helpers.js';

const parse = (value) => parseClientMessage(JSON.stringify(value));

test('the four message kinds are accepted', () => {
  assert.equal(PROTOCOL_VERSION, 2); // 2 since P3 (SPEC §17)
  assert.deepEqual(parse({ t: 'hello', v: 1 }), { t: 'hello', v: 1 });
  assert.deepEqual(parse({ t: 'hello', v: 7 }), { t: 'hello', v: 7 });
  assert.deepEqual(parse({ t: 'input', left: true, right: false, jump: true }), { t: 'input', left: true, right: false, jump: true });
  assert.deepEqual(parse({ t: 'reset' }), { t: 'reset' });
  assert.deepEqual(parse({ t: 'ping', id: 12.5 }), { t: 'ping', id: 12.5 });
});

test('extra fields are dropped', () => {
  assert.deepEqual(parse({ t: 'reset', world: {} }), { t: 'reset' });
  assert.deepEqual(parse({ t: 'input', left: false, right: false, jump: false, x: 5 }), { t: 'input', left: false, right: false, jump: false });
});

const junk = [
  '', ' ', 'hello', '{', '[]', '[1]', 'null', 'true', '5', '"reset"', '{}',
  '{"t":5}', '{"t":"teleport"}', '{"t":"__proto__"}', '{"t":"constructor"}', '{"t":"toString"}',
  '{"t":"hello"}', '{"t":"hello","v":"1"}', '{"t":"hello","v":1.5}',
  '{"t":"input"}', '{"t":"input","left":1,"right":false,"jump":false}', '{"t":"input","left":true,"right":false}',
  '{"t":"input","left":"false","right":false,"jump":false}',
  '{"t":"ping"}', '{"t":"ping","id":"1"}', '{"t":"ping","id":null}', '{"t":"ping","id":1e999}',
];
test('junk is rejected without throwing', () => {
  for (const raw of junk) assert.equal(parseClientMessage(raw), null, raw);
});

test('only text is accepted', () => {
  for (const raw of [undefined, null, 5, {}, { t: 'reset' }, ['{"t":"reset"}']]) assert.equal(parseClientMessage(raw), null);
});

test('oversized messages are rejected', () => {
  const ok = JSON.stringify({ t: 'reset', pad: 'x'.repeat(100) });
  assert.deepEqual(parseClientMessage(ok), { t: 'reset' });
  assert.equal(parseClientMessage(JSON.stringify({ t: 'reset', pad: 'x'.repeat(MAX_MESSAGE_CHARS) })), null);
});

test('random garbage never throws', () => {
  const alphabet = '{}[]":,tinputresetpinghellofalse0123456789.- \\\u0000é';
  const random = prng(5);
  for (let i = 0; i < seedCount(20) * 200; i++) {
    let raw = '';
    const length = Math.floor(random() * 60);
    for (let j = 0; j < length; j++) raw += alphabet[Math.floor(random() * alphabet.length)];
    assert.doesNotThrow(() => parseClientMessage(raw), raw);
  }
});
