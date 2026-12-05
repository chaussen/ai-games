// LOCKED. T21: the real host with real WebSocket players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PROTOCOL_VERSION } from '../../src/shared/constants.js';
import { createGameServer } from '../../src/server/game-server.js';
import { connect, until, rawGet } from './netkit.js';
import { makeLevel, assertSane, GROUND } from './helpers.js';

const level = () => makeLevel({ chars: [[100, GROUND], [400, GROUND]] });
const R = { t: 'input', left: false, right: true, jump: false };
const J = { t: 'input', left: false, right: false, jump: true };
const NONE = { t: 'input', left: false, right: false, jump: false };

async function withHost(options, body) {
  const host = await createGameServer({ level: level(), port: 0, host: '127.0.0.1', autoTick: false, ...options });
  const clients = [];
  const join = async () => { const c = await connect(host.port); clients.push(c); return c; };
  try {
    await body(host, join);
  } finally {
    for (const c of clients) c.close();
    await host.close();
  }
}

test('hello gets a welcome with your character and the level', () => withHost({}, async (host, join) => {
  const a = await join();
  const welcome = await a.hello();
  assert.equal(welcome.v, PROTOCOL_VERSION);
  assert.equal(welcome.you, 'c1');
  assert.equal(welcome.level.width, 3200);
  assert.ok(Array.isArray(welcome.level.solids));
  assert.equal((await (await join()).hello()).you, 'c2');
}));

test('the fifth player is told the game is full', () => withHost({}, async (host, join) => {
  for (let i = 0; i < 4; i++) await (await join()).hello();
  const fifth = await join();
  fifth.send({ t: 'hello', v: PROTOCOL_VERSION });
  await fifth.next('full');
  await fifth.closedByServer();
}));

test('a wrong version is refused', () => withHost({}, async (host, join) => {
  const old = await join();
  old.send({ t: 'hello', v: 0 });
  assert.equal((await old.next('error')).reason, 'version');
  await old.closedByServer();
  assert.deepEqual(host.session.world.chars.map((c) => c.id), ['c1', 'c2']);
}));

test('before hello a visitor controls nothing and receives no game state', () => withHost({}, async (host, join) => {
  const lurker = await join();
  lurker.send(R);
  lurker.send({ t: 'reset' });
  await lurker.sync();
  host.tick();
  await lurker.sync();
  assert.equal(lurker.history.filter((m) => m.t === 'state').length, 0);
  assert.equal(host.session.world.chars[0].x, 100);
}));

test('every tick sends one state to every player', () => withHost({}, async (host, join) => {
  const a = await join();
  const b = await join();
  await a.hello();
  await b.hello();
  host.tick();
  const [sa, sb] = [await a.next('state'), await b.next('state')];
  assert.deepEqual(sa, sb);
  assert.deepEqual(Object.keys(sa).filter((k) => !['finished', 'key', 'out'].includes(k)).sort(), ['boxes', 'chars', 'plates', 'platforms', 'players', 't', 'tick']); // P3 keys: t31
  assert.equal(sa.tick, 1);
  assert.deepEqual(sa.players, ['c1', 'c2']);
  await a.sync();
  assert.equal(a.history.filter((m) => m.t === 'state').length, 1);
}));

test('inputs move the character, and a tap between ticks still jumps', () => withHost({}, async (host, join) => {
  const a = await join();
  await a.hello();
  a.send(R);
  await a.sync();
  for (let i = 0; i < 5; i++) host.tick();
  assert.equal(host.session.world.chars[0].x, 150);
  a.send(NONE);
  a.send(J);
  a.send(NONE);
  await a.sync();
  host.tick();
  assert.ok(host.session.world.chars[0].y < GROUND);
}));

test('reset works over the network', () => withHost({}, async (host, join) => {
  const a = await join();
  await a.hello();
  a.send(R);
  await a.sync();
  for (let i = 0; i < 5; i++) host.tick();
  a.send(NONE);
  a.send({ t: 'reset' });
  await a.sync();
  host.tick();
  assert.equal(host.session.world.chars[0].x, 100);
}));

test('ping is answered without waiting for a tick, even before hello', () => withHost({}, async (host, join) => {
  const a = await join();
  await a.sync();
  assert.equal(host.session.world.tick, 0);
}));

test('closing the connection frees the character', () => withHost({}, async (host, join) => {
  const a = await join();
  const b = await join();
  const c = await join();
  await a.hello();
  await b.hello();
  await c.hello();
  c.close();
  await until(() => host.session.world.chars.length === 2, 'c3 to be removed');
  host.tick();
  assert.deepEqual((await a.next('state')).players, ['c1', 'c2']);
}));

test('junk, huge and binary messages cannot hurt the host or other players', () => withHost({}, async (host, join) => {
  const good = await join();
  await good.hello();
  const bad = await join();
  await bad.hello();
  for (const raw of ['nonsense', '{', '[1,2]', '{"t":"input","left":"yes"}', Buffer.from([0, 255, 1, 2])]) bad.sendRaw(raw);
  await bad.sync();
  bad.sendRaw('x'.repeat(5000));
  await bad.closedByServer();
  await until(() => host.session.world.chars.length === 2 && host.session.world.tick === 0, 'cleanup');
  good.send(R);
  await good.sync();
  host.tick();
  assert.equal(host.session.world.chars[0].x, 110);
  assertSane(host.session.world);
}));

test('the same port serves the game page, and nothing private', () => withHost({}, async (host) => {
  const page = await rawGet(host.port, '/');
  assert.equal(page.status, 200);
  assert.match(page.type, /text\/html/);
  const script = await rawGet(host.port, '/src/shared/sim.js');
  assert.equal(script.status, 200);
  assert.match(script.type, /javascript/);
  for (const url of ['/package.json', '/../package.json', '/src/server/game-server.js', '/nope']) {
    assert.equal((await rawGet(host.port, url)).status, 404, url);
  }
}));

test('with its own clock the host runs at about 60 ticks per second', () => withHost({ autoTick: true }, async (host, join) => {
  const a = await join();
  await a.hello();
  const start = host.session.world.tick;
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const ran = host.session.world.tick - start;
  assert.ok(ran >= 40 && ran <= 75, `ran ${ran} ticks in one second`);
}));

test('close() frees the port even with players connected', async () => {
  const host = await createGameServer({ level: level(), port: 0, host: '127.0.0.1', autoTick: true });
  const a = await connect(host.port);
  await a.hello();
  await host.close();
  await a.closedByServer();
  const again = await createGameServer({ level: level(), port: host.port, host: '127.0.0.1', autoTick: false });
  await again.close();
});

test('a level file can be loaded by path', async () => {
  const levelPath = fileURLToPath(new URL('../../levels/playground.json', import.meta.url));
  const host = await createGameServer({ levelPath, port: 0, host: '127.0.0.1', autoTick: false });
  assert.equal(host.session.world.chars.length, 2);
  await host.close();
});

test('"npm start" prints how to join and serves the game', { timeout: 20000 }, async () => {
  const child = spawn(process.execPath, ['src/server/server.js'], { cwd: fileURLToPath(new URL('../../', import.meta.url)), env: { ...process.env, PORT: '0' } });
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  try {
    await until(() => /Listening on port \d+/.test(output), `the start message; got: ${output}`);
    const port = Number(output.match(/Listening on port (\d+)/)[1]);
    assert.match(output, new RegExp(`http://localhost:${port}/`));
    assert.equal((await rawGet(port, '/')).status, 200);
  } finally {
    child.kill();
  }
});
