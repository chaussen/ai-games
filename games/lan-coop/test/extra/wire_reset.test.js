// Own test (T31 hardening): the level over the real wire, on the real testbed level.
// The card wants: ONE page holding R long enough resets the level on EVERY page, and a page
// that only taps R sends nothing. The page side of that chain — a tap sends no message, a
// hold sends exactly one {t:'reset'} — is locked (t31_lan_level.test.js "page: R must be
// held…"). This test covers the rest of the chain that only the wire can show: that host
// applies that ONE message for all players, and both pages see the same level back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { PROTOCOL_VERSION } from '../../src/shared/constants.js';
import { createGameServer } from '../../src/server/game-server.js';

const levelPath = fileURLToPath(new URL('../../levels/testbed.json', import.meta.url));

async function until(cond, what, ms = 20000) {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > ms) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/** One player's page: its socket, and the messages the host sends it, newest last. */
async function page(port) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const inbox = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (typeof message === 'object' && message !== null && !Array.isArray(message)) inbox.push(message);
  });
  socket.addEventListener('error', () => {});
  socket.addEventListener('close', () => {});
  await new Promise((resolve) => socket.once('open', resolve));
  socket.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION }));
  await until(() => inbox.some((m) => m.t === 'welcome' || m.t === 'full' || m.t === 'error'), 'the welcome');
  const latest = () => {
    for (let i = inbox.length - 1; i >= 0; i -= 1) if (inbox[i].t === 'state') return inbox[i];
    return null;
  };
  const you = inbox.find((m) => m.t === 'welcome')?.you;
  return { socket, latest, you };
}

test('wire: a fall on one page is seen by the other page, and one reset message clears it for both', async () => {
  const host = await createGameServer({ levelPath, port: 0, host: '127.0.0.1', autoTick: true });
  try {
    const a = await page(host.port);
    const b = await page(host.port);
    assert.ok(a.you && b.you, 'both pages get a character');
    assert.notEqual(a.you, b.you, 'each page gets its own character');

    // b walks right: it pushes the box towards the pit and falls in after it.
    b.socket.send(JSON.stringify({ t: 'input', left: false, right: true, jump: false }));
    await until(() => b.latest()?.out.some((body) => body.kind === 'char' && body.id === b.you), 'the walker to fall out');
    const onA = a.latest()?.out ?? [];
    assert.ok(onA.some((body) => body.kind === 'char' && body.id === b.you), 'the other page sees the same fall');

    // a is the page that finished holding R; b never sends a reset at any point.
    a.socket.send(JSON.stringify({ t: 'reset' }));
    const cleared = (p) => {
      const state = p.latest();
      const back = state && state.out.length === 0 && state.chars.some((c) => c.id === p.you);
      return back ? state : null;
    };
    let seen = null;
    await until(() => {
      const one = cleared(a);
      const two = cleared(b);
      if (one && two) {
        seen = { a: one, b: two };
        return true;
      }
      return false;
    }, 'both pages to show the level back');
    assert.ok(seen.a.finished === false && seen.b.finished === false, 'a reset does not finish the level');
    const box = seen.b.boxes.find((body) => body.id === 'box1');
    assert.ok(box && box.x === 1150 && box.y === 1600, 'the box that fell out is put back where the level says');
  } finally {
    await host.close();
  }
});
