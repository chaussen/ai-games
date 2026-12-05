// The LAN host: web server + WebSocket + game clock. Task T21. Contract: docs/SPEC.md section 12.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { WebSocketServer, WebSocket } from 'ws';
import { MAX_MESSAGE_CHARS, PROTOCOL_VERSION } from '../shared/constants.js';
import { parseLevel } from '../shared/level.js';
import { parseClientMessage } from './protocol.js';
import { createSession, join, leave, setInput, requestReset, tickSession, listPlayers } from './session.js';
import { resolveStatic, contentType } from './static.js';
import { handleJoinRequest } from './join-info.js';
import { createStepper } from '../shared/stepper.js';

/** Resolves to { port, session, tick(), close() }. */
export async function createGameServer(options = {}) {
  const { port = 0, host = '0.0.0.0', tickMs = 1000 / 60, autoTick = true } = options;
  const level = options.level !== undefined
    ? parseLevel(options.level)
    : parseLevel(JSON.parse(await readFile(options.levelPath, 'utf8')));
  const session = createSession(level);

  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET') {
      res.statusCode = 405;
      res.end('Method Not Allowed');
      return;
    }
    if (handleJoinRequest(req, res, server.address().port)) return;
    const file = resolveStatic(req.url);
    if (file === null) {
      res.statusCode = 404;
      res.end('Not Found');
      return;
    }
    readFile(file).then((data) => {
      res.setHeader('Content-Type', contentType(file));
      res.end(data);
    }).catch(() => {
      res.statusCode = 404;
      res.end('Not Found');
    });
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MESSAGE_CHARS });
  wss.on('error', () => {});
  const clients = new Set();
  let nextClient = 0;

  function send(socket, message) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }

  function tick() {
    const state = { t: 'state', ...tickSession(session), players: listPlayers(session) };
    const text = JSON.stringify(state);
    for (const client of clients) {
      if (!client.joined || client.socket.readyState !== WebSocket.OPEN) continue;
      if (client.socket.bufferedAmount > 65536) continue;
      client.socket.send(text);
    }
  }

  wss.on('connection', (socket) => {
    const client = { socket, joined: false, clientId: `p${++nextClient}` };
    clients.add(client);
    socket.on('error', () => {});

    socket.on('message', (data, isBinary) => {
      if (isBinary) return;
      const message = parseClientMessage(data.toString());
      if (message === null) return;
      if (message.t === 'ping') {
        send(socket, { t: 'pong', id: message.id });
        return;
      }
      if (message.t === 'hello') {
        if (client.joined) return;
        if (message.v !== PROTOCOL_VERSION) {
          send(socket, { t: 'error', reason: 'version' });
          socket.close();
          return;
        }
        const charId = join(session, client.clientId);
        if (charId === null) {
          send(socket, { t: 'full' });
          socket.close();
          return;
        }
        client.joined = true;
        send(socket, { t: 'welcome', v: PROTOCOL_VERSION, you: charId, level });
        return;
      }
      if (!client.joined) return;
      if (message.t === 'input') setInput(session, client.clientId, message);
      else if (message.t === 'reset') requestReset(session);
    });

    socket.on('close', () => {
      clients.delete(client);
      if (client.joined) leave(session, client.clientId);
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const stepper = createStepper({ tickMs });
  let timer = null;
  if (autoTick) {
    let last = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      const ticks = stepper.advance(now - last);
      last = now;
      for (let i = 0; i < ticks; i++) tick();
    }, 4);
  }

  async function close() {
    if (timer !== null) clearInterval(timer);
    for (const client of clients) client.socket.terminate();
    clients.clear();
    await new Promise((resolve) => {
      wss.close();
      server.closeAllConnections?.();
      server.close(() => resolve());
    });
  }

  return { port: server.address().port, session, tick, close };
}
