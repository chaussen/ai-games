// LOCKED. T22: the page each player opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot } from '../../src/shared/sim.js';
import { createNetClient } from '../../src/client/net.js';
import { startLan } from '../../src/client/lan-app.js';
import { fakeWindow, fakeCanvas, fakeSocketClass } from './fakes.js';
import { makeLevel, GROUND } from './helpers.js';

const level = parseLevel(makeLevel({ chars: [[100, GROUND], [400, GROUND]] }));
const state = (extra = {}) => ({ t: 'state', ...snapshot(createWorld(level)), players: ['c1', 'c2'], ...extra });
const welcome = { t: 'welcome', v: 1, you: 'c2', level };
const input = (left = false, right = false, jump = false) => ({ t: 'input', left, right, jump });

test('net client: says hello once open, sends nothing before that', () => {
  const Socket = fakeSocketClass();
  const net = createNetClient({ WebSocketImpl: Socket, url: 'ws://x/ws', handlers: {} });
  assert.equal(Socket.last.url, 'ws://x/ws');
  net.sendInput({ left: true, right: false, jump: false });
  net.sendReset();
  net.ping(1);
  assert.deepEqual(Socket.last.sent, []);
  Socket.last.serverOpen();
  assert.deepEqual(Socket.last.sent, [{ t: 'hello', v: 1 }]);
  net.sendInput({ left: true, right: false, jump: false });
  net.sendReset();
  net.ping(7);
  assert.deepEqual(Socket.last.sent.slice(1), [input(true), { t: 'reset' }, { t: 'ping', id: 7 }]);
});

test('net client: passes host messages to handlers and ignores junk', () => {
  const Socket = fakeSocketClass();
  const got = [];
  const handlers = {};
  for (const name of ['onWelcome', 'onState', 'onFull', 'onPong', 'onError', 'onClose']) handlers[name] = (m) => got.push([name, m?.t]);
  createNetClient({ WebSocketImpl: Socket, url: 'ws://x/ws', handlers });
  Socket.last.serverOpen();
  for (const m of [welcome, state(), { t: 'full' }, { t: 'pong', id: 1 }, { t: 'error', reason: 'version' }, 'garbage', 'null', { t: 'dance' }]) Socket.last.serverSends(m);
  Socket.last.serverCloses();
  assert.deepEqual(got, [['onWelcome', 'welcome'], ['onState', 'state'], ['onFull', 'full'], ['onPong', 'pong'], ['onError', 'error'], ['onClose', undefined]]);
});

function boot({ open = true, greet = true } = {}) {
  const window = fakeWindow();
  const canvas = fakeCanvas();
  const hud = { textContent: '' };
  const Socket = fakeSocketClass();
  const app = startLan({ window, canvas, hud, WebSocketImpl: Socket, url: 'ws://x/ws' });
  const socket = Socket.last;
  if (open) socket.serverOpen();
  if (open && greet) {
    socket.serverSends(welcome);
    socket.serverSends(state());
  }
  const inputs = () => socket.sent.filter((m) => m.t === 'input');
  const clear = () => { socket.sent.length = 0; };
  if (open && greet) clear();
  return { window, canvas, hud, socket, app, inputs, clear };
}
const yous = (canvas) => canvas.context.calls.filter((c) => c.op === 'fillText' && c.args[0] === 'YOU');

test('page: shows connecting, then who you are and how many are playing', () => {
  const before = boot({ open: false });
  assert.match(before.hud.textContent, /connecting/i);
  const { hud, window, canvas } = boot();
  window.frame();
  assert.match(hud.textContent, /c2/);
  assert.match(hud.textContent, /players 2/i);
  assert.ok(canvas.context.calls.length > 0);
  assert.equal(yous(canvas).length, 1);
});

test('page: frames before the first state do not crash', () => {
  const { window, socket } = boot({ greet: false });
  window.frame();
  socket.serverSends(welcome);
  window.frame();
});

test('page: draws the newest state', () => {
  const { window, canvas, socket } = boot();
  const moved = state();
  moved.chars[1].x = 2000;
  socket.serverSends(moved);
  canvas.context.calls.length = 0;
  window.frame();
  assert.ok(canvas.context.calls.some((c) => c.op === 'fillRect' && Math.abs(c.args[0] - 800) < 0.001));
});

test('page: sends input only when it changes, including quick taps', () => {
  const { window, inputs } = boot();
  window.key('keydown', 'KeyD');
  window.key('keydown', 'KeyD', { repeat: true });
  window.frame();
  window.frame();
  assert.deepEqual(inputs(), [input(false, true)]);
  window.key('keydown', 'Space');
  window.key('keyup', 'Space');
  window.key('keyup', 'KeyD');
  assert.deepEqual(inputs().slice(1), [input(false, true, true), input(false, true), input()]);
});

test('page: arrow keys and space do not scroll', () => {
  const { window } = boot();
  assert.equal(window.key('keydown', 'Space').prevented, true);
  assert.equal(window.key('keydown', 'ArrowUp').prevented, true);
  assert.equal(window.key('keydown', 'KeyQ').prevented, false);
});

test('page: switching away releases the keys', () => {
  for (const lose of [(w) => w.emit('blur'), (w) => { w.document.hidden = true; w.document.emit('visibilitychange'); }]) {
    const { window, inputs } = boot();
    window.key('keydown', 'KeyA');
    lose(window);
    assert.deepEqual(inputs(), [input(true), input()]);
  }
});

test('page: R asks for a reset once per press', () => {
  const { window, socket } = boot();
  window.key('keydown', 'KeyR');
  window.key('keydown', 'KeyR', { repeat: true });
  assert.deepEqual(socket.sent, [{ t: 'reset' }]);
});

test('page: measures and shows the delay', () => {
  const { window, socket, hud } = boot();
  const pinger = [...window.intervals.values()].find((i) => i.ms === 1000);
  assert.ok(pinger, 'expected window.setInterval(..., 1000)');
  pinger.fn();
  const ping = socket.sent.find((m) => m.t === 'ping');
  window.advanceClock(30);
  socket.serverSends({ t: 'pong', id: ping.id });
  window.frame();
  assert.match(hud.textContent, /delay 30 ms/i);
});

test('page: explains a full game, a version problem and a lost connection', () => {
  const full = boot({ greet: false });
  full.socket.serverSends({ t: 'full' });
  full.socket.serverCloses();
  full.window.frame();
  assert.match(full.hud.textContent, /full/i);
  const old = boot({ greet: false });
  old.socket.serverSends({ t: 'error', reason: 'version' });
  old.socket.serverCloses();
  assert.match(old.hud.textContent, /reload/i);
  const lost = boot();
  lost.socket.serverCloses();
  lost.window.frame();
  assert.match(lost.hud.textContent, /disconnected.*reload/i);
  lost.window.key('keydown', 'KeyD');
  for (const i of lost.window.intervals.values()) i.fn();
});

test('page: stop() cleans everything up', () => {
  const { window, app, socket } = boot();
  window.frame();
  app.stop();
  assert.equal(socket.readyState, 3);
  assert.equal(window.pendingFrames(), 0);
  assert.equal(window.intervals.size, 0);
  assert.equal(window.count() + window.document.count(), 0);
});
