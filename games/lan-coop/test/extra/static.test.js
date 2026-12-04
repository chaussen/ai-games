// T20 hardening: extra path attacks of our own, all refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStatic } from '../../src/server/static.js';

const attacks = [
  '/src/shared/../server/session.js',
  '/src/client/%2e%2e/static.js',
  '/levels/../../package.json',
  '/src/shared/sim.js/../render.js',
  '/SRC/shared/sim.js',
  '/src/shared/sim.js%00',
  '/src/shared/sim.js ',
  '/public/index.html',
  '/docs/SPEC.md',
  '/src/shared/',
  '/src\\shared\\sim.js',
  '/src/shared/sim.js%2f..%2fserver.js',
];

test('extra path attacks are refused', () => {
  for (const url of attacks) assert.equal(resolveStatic(url), null, url);
});
