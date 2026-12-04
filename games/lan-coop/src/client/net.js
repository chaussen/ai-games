// The player's connection to the host. Task T22. Contract: docs/SPEC.md section 13.

import { PROTOCOL_VERSION } from '../shared/constants.js';

const OPEN = 1;
const HANDLERS = { welcome: 'onWelcome', state: 'onState', full: 'onFull', pong: 'onPong', error: 'onError' };

/** Returns { sendInput(input), sendReset(), ping(id), close() }. */
export function createNetClient({ WebSocketImpl, url, handlers = {} }) {
  const socket = new WebSocketImpl(url);

  function send(message) {
    if (socket.readyState === OPEN) socket.send(JSON.stringify(message));
  }

  socket.addEventListener('open', () => send({ t: 'hello', v: PROTOCOL_VERSION }));
  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (bad) {
      return;
    }
    if (typeof message !== 'object' || message === null || Array.isArray(message)) return;
    const name = HANDLERS[message.t];
    if (name && typeof handlers[name] === 'function') handlers[name](message);
  });
  socket.addEventListener('close', () => {
    if (typeof handlers.onClose === 'function') handlers.onClose();
  });
  socket.addEventListener('error', () => {});

  return {
    sendInput: (input) => send({ t: 'input', left: input.left === true, right: input.right === true, jump: input.jump === true }),
    sendReset: () => send({ t: 'reset' }),
    ping: (id) => send({ t: 'ping', id }),
    close: () => socket.close(),
  };
}
