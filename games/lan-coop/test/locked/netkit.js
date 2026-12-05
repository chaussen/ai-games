// LOCKED. A tiny real WebSocket test client for the game host.
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import { PROTOCOL_VERSION } from '../../src/shared/constants.js';

const LIMIT_MS = 3000;

export async function connect(port) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const inbox = [];
  const waiting = [];
  const history = [];
  let closed = false;
  const wake = () => { for (const check of [...waiting]) check(); };
  socket.on('message', (data) => { const message = JSON.parse(data.toString()); history.push(message); inbox.push(message); wake(); });
  socket.on('close', () => { closed = true; wake(); });
  socket.on('error', () => {});
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });

  const waitFor = (find, what) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { remove(); reject(new Error(`timed out waiting for ${what}; got ${JSON.stringify(inbox.map((m) => m.t))}`)); }, LIMIT_MS);
    const remove = () => { clearTimeout(timer); const i = waiting.indexOf(check); if (i >= 0) waiting.splice(i, 1); };
    const check = () => { const result = find(); if (result !== undefined) { remove(); resolve(result); } };
    waiting.push(check);
    check();
  });

  let pingId = 0;
  const client = {
    socket,
    history,
    inbox,
    sendRaw: (data) => socket.send(data),
    send: (message) => socket.send(JSON.stringify(message)),
    /** next unread message of this type (earlier ones of other types stay in the inbox) */
    next: (type) => waitFor(() => {
      const i = inbox.findIndex((m) => m.t === type);
      return i < 0 ? undefined : inbox.splice(i, 1)[0];
    }, `message "${type}"`),
    closedByServer: () => waitFor(() => (closed ? true : undefined), 'the connection to close'),
    /** Returns once the host has handled everything sent before this call. */
    async sync() {
      const id = ++pingId;
      client.send({ t: 'ping', id });
      const pong = await client.next('pong');
      assert.equal(pong.id, id);
    },
    async hello() {
      client.send({ t: 'hello', v: PROTOCOL_VERSION });
      return client.next('welcome');
    },
    close() { socket.close(); },
  };
  return client;
}

export async function until(check, what) {
  const end = Date.now() + LIMIT_MS;
  while (!check()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/** HTTP GET that sends the path exactly as written. */
export function rawGet(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, type: response.headers['content-type'] ?? '', body }));
    }).on('error', reject);
  });
}
