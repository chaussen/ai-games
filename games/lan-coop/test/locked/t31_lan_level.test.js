// LOCKED. T31: the level over LAN. SPEC §17 (and §10, §12, §13).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PROTOCOL_VERSION, RESET_HOLD_MS } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot, allCharIds } from '../../src/shared/sim.js';
import { createSession, join, leave, setInput, tickSession, listPlayers } from '../../src/server/session.js';
import { createGameServer } from '../../src/server/game-server.js';
import { startLan } from '../../src/client/lan-app.js';
import { connect, until } from './netkit.js';
import { fakeWindow, fakeCanvas, fakeSocketClass } from './fakes.js';
import { makeLevel, pitFloor, GROUND } from './helpers.js';

const R = { left: false, right: true, jump: false };
const NONE = { left: false, right: false, jump: false };
const DOOR = { x: 2400, y: 1500, w: 300, h: 200 };
const root = fileURLToPath(new URL('../../', import.meta.url));

/** c1 and c2 are the minimum; spawn 3 is at the pit edge, with the key on it. */
function pitData() {
  const data = makeLevel({
    floor: false, solids: pitFloor(1400, 1700), bottom: 'open',
    chars: [[100, GROUND], [300, GROUND]], key: { x: 1320, y: 1620, w: 60, h: 60 }, door: { ...DOOR },
  });
  data.spawns[2] = { x: 1300, y: GROUND };
  return data;
}

function tickUntil(session, check, limit = 300) {
  for (let t = 0; t < limit; t++) {
    if (check()) return;
    tickSession(session);
  }
  assert.fail('condition never met');
}

test('session: a joiner may take an out character, which comes back on its timer', () => {
  const s = createSession(parseLevel(pitData()));
  ['a', 'b', 'c'].forEach((p) => join(s, p));
  setInput(s, 'c', R);
  tickUntil(s, () => s.world.out.some((o) => o.id === 'c3'));
  setInput(s, 'c', NONE);
  leave(s, 'a');
  assert.equal(join(s, 'd'), 'c1', 'c1 is free and in play');
  leave(s, 'c');
  assert.deepEqual(allCharIds(s.world), ['c1', 'c2'], 'above the minimum: the out c3 is removed for good');
  assert.equal(join(s, 'e'), 'c3', 'c1 and c2 are owned: a new c3, added at its spawn');
  assert.ok(s.world.chars.some((c) => c.id === 'c3'));
});

test('session: out characters count for full and for the minimum', () => {
  const s = createSession(parseLevel(pitData()));
  ['a', 'b', 'c', 'd'].forEach((p) => join(s, p));
  setInput(s, 'c', R);
  tickUntil(s, () => s.world.out.some((o) => o.id === 'c3'));
  assert.equal(join(s, 'e'), null, 'four characters exist (one is out): the game is full');
  const t = createSession(parseLevel(pitData()));
  join(t, 'a');
  join(t, 'b');
  t.world.chars[1].x = 1300;
  setInput(t, 'b', R);
  tickUntil(t, () => t.world.out.some((o) => o.id === 'c2'));
  leave(t, 'b');
  assert.deepEqual(allCharIds(t.world), ['c1', 'c2'], 'at the minimum: c2 stays, out, and will come back');
  assert.deepEqual(listPlayers(t), ['c1']);
});

async function withHost(level, body) {
  const host = await createGameServer({ level, port: 0, host: '127.0.0.1', autoTick: false });
  const clients = [];
  try {
    await body(host, async () => { const c = await connect(host.port); clients.push(c); return c; });
  } finally {
    for (const c of clients) c.close();
    await host.close();
  }
}

test('host: welcome has version 2; state carries out, key and finished', () => withHost(pitData(), async (host, join) => {
  const a = await join();
  const welcome = await a.hello();
  assert.equal(welcome.v, PROTOCOL_VERSION);
  assert.equal(PROTOCOL_VERSION, 2);
  assert.deepEqual(welcome.level.key, { x: 1320, y: 1620, w: 60, h: 60 });
  host.tick();
  const state = await a.next('state');
  assert.deepEqual(Object.keys(state).sort(), ['boxes', 'chars', 'finished', 'key', 'out', 'plates', 'platforms', 'players', 't', 'tick']);
  assert.deepEqual(state.key, { x: 1320, y: 1620, w: 60, h: 60, carrier: null });
  assert.deepEqual(state.out, []);
  assert.equal(state.finished, false);
}));

test('host: a key carrier who disconnects drops the key; the others see it', () => withHost(pitData(), async (host, join) => {
  const players = [];
  for (let i = 0; i < 3; i++) { const c = await join(); await c.hello(); players.push(c); }
  host.tick();
  for (const p of players) assert.equal((await p.next('state')).key.carrier, 'c3', 'c3 spawned on the key');
  players[2].close();
  await until(() => host.session.world.chars.length === 2, 'c3 to leave');
  host.tick();
  for (const p of players.slice(0, 2)) assert.equal((await p.next('state')).key.carrier, null);
}));

test('host: a reset brings back the fallen and puts the key home', () => withHost(pitData(), async (host, join) => {
  const players = [];
  for (let i = 0; i < 3; i++) { const c = await join(); await c.hello(); players.push(c); }
  players[2].send({ t: 'input', ...R });
  await players[2].sync();
  for (let t = 0; t < 60 && !host.session.world.out.length; t++) host.tick();
  assert.equal(host.session.world.out[0].id, 'c3');
  players[0].send({ t: 'reset' });
  await players[0].sync();
  for (const p of players) p.inbox.length = 0;
  host.tick();
  const state = await players[0].next('state');
  assert.deepEqual(state.out, []);
  assert.deepEqual(state.chars.map((c) => c.id), ['c1', 'c2', 'c3']);
}));

function startServer(env) {
  const child = spawn(process.execPath, ['src/server/server.js'], { cwd: root, env: { ...process.env, PORT: '0', ...env } });
  const run = { output: '', code: null };
  child.stdout.on('data', (d) => { run.output += d; });
  child.stderr.on('data', (d) => { run.output += d; });
  child.on('exit', (code) => { run.code = code; });
  return { child, run };
}

test('npm start: LEVEL picks the level file', async () => {
  const { child, run } = startServer({ LEVEL: 'testbed' });
  try {
    await until(() => /Listening on port \d+/.test(run.output), `the start message; got: ${run.output}`);
    assert.match(run.output, /Level: testbed/);
    const client = await connect(Number(run.output.match(/Listening on port (\d+)/)[1]));
    const welcome = await client.hello();
    client.close();
    assert.equal(welcome.level.name, 'testbed');
  } finally {
    child.kill();
  }
});

test('npm start: an unknown or unsafe LEVEL is refused in plain words', async () => {
  for (const name of ['nope', '../tools/tasks', 'testbed.json']) {
    const { child, run } = startServer({ LEVEL: name });
    try {
      await until(() => run.code !== null, `the host to exit for LEVEL=${name}; got: ${run.output}`);
      assert.equal(run.code, 1, `exit code for LEVEL=${name}`);
      assert.match(run.output, /level/i);
      assert.ok(run.output.includes(name), `the message names "${name}"`);
      assert.doesNotMatch(run.output, /Listening/);
    } finally {
      child.kill();
    }
  }
});

// ---- the LAN page ----

const pageLevel = parseLevel(pitData());
const pageState = (extra = {}) => ({ t: 'state', ...snapshot(createWorld(pageLevel)), players: ['c1', 'c2'], ...extra });

function boot() {
  const window = fakeWindow();
  const hud = { textContent: '' };
  const Socket = fakeSocketClass();
  const app = startLan({ window, canvas: fakeCanvas(), hud, WebSocketImpl: Socket, url: 'ws://x/ws' });
  const socket = Socket.last;
  socket.serverOpen();
  socket.serverSends({ t: 'welcome', v: PROTOCOL_VERSION, you: 'c2', level: pageLevel });
  socket.serverSends(pageState());
  socket.sent.length = 0;
  const resets = () => socket.sent.filter((m) => m.t === 'reset').length;
  const wait = (ms) => { window.advanceClock(ms); window.frame(0); };
  return { window, hud, socket, app, resets, wait };
}

test('page: R must be held for RESET_HOLD_MS; then one reset', () => {
  const { window, hud, resets, wait } = boot();
  window.key('keydown', 'KeyR');
  assert.equal(resets(), 0, 'a press alone does nothing');
  assert.match(hud.textContent, /keep holding r/i);
  wait(RESET_HOLD_MS - 50);
  assert.equal(resets(), 0);
  window.key('keydown', 'KeyR', { repeat: true });
  wait(50);
  assert.equal(resets(), 1);
  assert.doesNotMatch(hud.textContent, /keep holding r/i);
  wait(3000);
  assert.equal(resets(), 1, 'holding on does not reset again');
  window.key('keyup', 'KeyR');
  window.key('keydown', 'KeyR');
  wait(RESET_HOLD_MS);
  assert.equal(resets(), 2, 'a new press and hold resets again');
});

test('page: letting go early, or losing focus, cancels the reset', () => {
  const early = boot();
  early.window.key('keydown', 'KeyR');
  early.wait(RESET_HOLD_MS / 2);
  early.window.key('keyup', 'KeyR');
  early.wait(RESET_HOLD_MS);
  assert.equal(early.resets(), 0);
  assert.doesNotMatch(early.hud.textContent, /keep holding r/i);
  for (const lose of [(w) => w.emit('blur'), (w) => { w.document.hidden = true; w.document.emit('visibilitychange'); }]) {
    const page = boot();
    page.window.key('keydown', 'KeyR');
    page.wait(RESET_HOLD_MS / 2);
    lose(page.window);
    page.wait(RESET_HOLD_MS);
    assert.equal(page.resets(), 0);
  }
  assert.equal(boot().window.key('keydown', 'KeyR').prevented, true, 'R never scrolls or types');
});

test('page: the HUD shows your fall countdown and the finish', () => {
  const { socket, hud, window } = boot();
  const base = pageState();
  socket.serverSends({ ...base, tick: 100, chars: base.chars.filter((c) => c.id !== 'c2'), out: [{ id: 'c2', kind: 'char', back: 220 }] });
  window.frame();
  assert.match(hud.textContent, /you fell.*back in 2 s/i);
  socket.serverSends({ ...base, tick: 160, chars: base.chars.filter((c) => c.id !== 'c2'), out: [{ id: 'c2', kind: 'char', back: 220 }] });
  assert.match(hud.textContent, /back in 1 s/i);
  socket.serverSends({ ...base, tick: 400, out: [{ id: 'c1', kind: 'char', back: 500 }] });
  assert.doesNotMatch(hud.textContent, /fell/i, 'someone else falling is not your countdown');
  socket.serverSends({ ...base, finished: true });
  assert.match(hud.textContent, /level complete/i);
  assert.match(hud.textContent, /c2/);
});
