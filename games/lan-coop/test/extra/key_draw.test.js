// T30 hardening: a carrier at the very top of the world (y 0) puts the key above the canvas; drawing must not throw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../../src/client/render.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot } from '../../src/shared/sim.js';

test('key carried by a character at y 0 draws without throwing', () => {
  const level = parseLevel(JSON.parse(readFileSync(new URL('../../levels/testbed.json', import.meta.url), 'utf8')));
  const state = snapshot(createWorld(level));
  state.chars[0] = { ...state.chars[0], y: 0 };
  state.key = { ...state.key, carrier: state.chars[0].id };
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
  assert.doesNotThrow(() => render(ctx, level, state, { you: 'c1' }));
  assert.ok(calls.some((c) => c[0] === 'fillRect' && c[2] < 0), 'key rect is above the top edge');
});
