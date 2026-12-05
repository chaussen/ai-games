// Join address and QR routes (not a task card; John asked for it). Never port 3000.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { joinUrls, handleJoinRequest } from '../../src/server/join-info.js';
import { lanUrls } from '../../src/server/lan-urls.js';
import { createGameServer } from '../../src/server/game-server.js';
import { encodeQr } from '../../src/server/qr.js';
import { qrToSvg } from '../../src/server/qr-draw.js';
import { showJoinPanel } from '../../src/client/join-panel.js';

const v4 = (address, internal = false) => ({ address, family: 'IPv4', internal });
const interfaces = {
  docker0: [v4('172.17.0.1')],
  lo: [v4('127.0.0.1', true)],
  'vEthernet (WSL)': [v4('172.28.32.1')],
  'VirtualBox Host-Only Network': [v4('192.168.56.1')],
  'Wi-Fi': [v4('192.168.1.23'), { address: 'fe80::1', family: 'IPv6', internal: false }],
  eth1: [v4('10.0.0.7')],
};

test('joinUrls: the same addresses as lanUrls, the likely real network first', () => {
  const urls = joinUrls(interfaces, 3000);
  assert.deepEqual([...urls].sort(), [...lanUrls(interfaces, 3000)].sort());
  assert.deepEqual(urls.slice(0, 2), ['http://192.168.1.23:3000/', 'http://10.0.0.7:3000/']);
  assert.deepEqual(joinUrls({}, 3000), []);
});

function fakeRes() {
  return { statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(b = '') { this.body = String(b); } };
}

test('handleJoinRequest: /join.json, /join.svg?i=N, and nothing else', () => {
  let res = fakeRes();
  assert.equal(handleJoinRequest({ url: '/join.json' }, res, 4321, interfaces), true);
  assert.equal(JSON.parse(res.body).urls[0], 'http://192.168.1.23:4321/');
  res = fakeRes();
  handleJoinRequest({ url: '/join.svg?i=1' }, res, 4321, interfaces);
  assert.equal(res.headers['Content-Type'], 'image/svg+xml');
  assert.equal(res.body, qrToSvg(encodeQr('http://10.0.0.7:4321/')));
  for (const bad of ['/join.svg?i=99', '/join.svg?i=-1', '/join.svg?i=x']) {
    res = fakeRes();
    handleJoinRequest({ url: bad }, res, 4321, interfaces);
    assert.equal(res.statusCode, 404, bad);
  }
  for (const other of ['/', '/join', '/join.json/x', '/src/client/render.js']) {
    assert.equal(handleJoinRequest({ url: other }, fakeRes(), 4321, interfaces), false, other);
  }
});

test('the game server answers /join.json and still 404s unknown paths', async () => {
  const levelPath = fileURLToPath(new URL('../../levels/playground.json', import.meta.url));
  const host = await createGameServer({ levelPath, port: 0, host: '127.0.0.1', autoTick: false });
  try {
    const json = await (await fetch(`http://127.0.0.1:${host.port}/join.json`)).json();
    assert.ok(Array.isArray(json.urls));
    for (const url of json.urls) assert.match(url, new RegExp(`^http://[0-9.]+:${host.port}/$`));
    assert.equal((await fetch(`http://127.0.0.1:${host.port}/join.svg?i=99`)).status, 404);
    assert.equal((await fetch(`http://127.0.0.1:${host.port}/nope`)).status, 404);
  } finally {
    await host.close();
  }
});

function fakeDocument() {
  const make = (tag) => ({ tag, children: [], className: '', textContent: '', listeners: {},
    append(...c) { this.children.push(...c); }, addEventListener(t, f) { this.listeners[t] = f; } });
  return { createElement: make, panel: { ...make('aside'), hidden: true } };
}

test('join panel: shown only on the host computer, with every address to try', async () => {
  const doc = fakeDocument();
  const fetchImpl = async () => ({ json: async () => ({ urls: ['http://192.168.1.23:3000/', 'http://10.0.0.7:3000/'] }) });
  assert.equal(await showJoinPanel({ document: doc, location: { hostname: '192.168.1.23' }, fetchImpl, panel: doc.panel }), false);
  assert.equal(await showJoinPanel({ document: doc, location: { hostname: 'localhost' }, fetchImpl, panel: doc.panel }), true);
  assert.equal(doc.panel.hidden, false);
  const [, image, address, others, hide] = doc.panel.children;
  assert.equal(image.src, '/join.svg?i=0');
  assert.equal(address.textContent, '192.168.1.23:3000');
  others.children[1].listeners.click();
  assert.equal(image.src, '/join.svg?i=1');
  assert.equal(address.textContent, '10.0.0.7:3000');
  hide.listeners.click();
  assert.equal(doc.panel.hidden, true);
});
