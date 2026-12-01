// LOCKED. T20: the files the host serves, and the addresses it prints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { resolveStatic, contentType } from '../../src/server/static.js';
import { lanUrls } from '../../src/server/lan-urls.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const at = (relative) => path.join(root, ...relative.split('/'));

test('game files are served', () => {
  assert.equal(resolveStatic('/'), at('public/index.html'));
  assert.equal(resolveStatic('/index.html'), at('public/index.html'));
  assert.equal(resolveStatic('/local.html'), at('public/local.html'));
  assert.equal(resolveStatic('/src/shared/sim.js'), at('src/shared/sim.js'));
  assert.equal(resolveStatic('/src/client/render.js?v=2'), at('src/client/render.js'));
  assert.equal(resolveStatic('/levels/playground.json'), at('levels/playground.json'));
});

const forbidden = [
  '/package.json', '/AGENTS.md', '/src/server/server.js', '/test/locked/helpers.js', '/node_modules/ws/index.js', '/.claude/settings.json',
  '/../package.json', '/src/client/../server/server.js', '/src/client/../../package.json', '/levels/../package.json',
  '/%2e%2e/package.json', '/src/client/%2e%2e%2fserver%2fserver.js', '/src/client/..%5cserver%5cserver.js',
  '/src\\server\\server.js', '/src/client/render.js%00.png', '/%E0%A4%A', '//etc/passwd', '/src/client/', '/src/client', '/src/shared/nothing-here.js', '', 'package.json',
];
test('everything else is refused', () => {
  for (const url of forbidden) assert.equal(resolveStatic(url), null, url);
});

test('content types', () => {
  assert.match(contentType('a/index.html'), /^text\/html/);
  assert.match(contentType('a/sim.js'), /^text\/javascript/);
  assert.match(contentType('a/level.json'), /^application\/json/);
});

test('LAN addresses: only real IPv4 network cards', () => {
  const interfaces = {
    lo: [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
    wifi: [
      { family: 'IPv6', address: 'fe80::1', internal: false },
      { family: 'IPv4', address: '192.168.1.23', internal: false },
    ],
    cable: [{ family: 4, address: '10.0.0.7', internal: false }],
    broken: undefined,
  };
  assert.deepEqual(lanUrls(interfaces, 3000), ['http://192.168.1.23:3000/', 'http://10.0.0.7:3000/']);
  assert.deepEqual(lanUrls({}, 3000), []);
});
