// The page each LAN player sees. Task T22. Contract: docs/SPEC.md section 13.
// Must be importable in Node: never touch window/document at the top level of this file.

import { createKeyboard, LAN_BINDINGS, RESET_KEY } from './keyboard.js';
import { createNetClient } from './net.js';
import { render } from './render.js';

/** Returns { stop() }. */
export function startLan({ window, canvas, hud, WebSocketImpl, url }) {
  const keyboard = createKeyboard(LAN_BINDINGS);
  const ctx = canvas.getContext('2d');
  let level = null;
  let latest = null;
  let you = null;
  let lastSent = null;
  let delay = null;
  let status = 'connecting';
  let stopped = false;
  let frameId = null;

  function hudText() {
    if (status === 'full') return 'Game is full — close this tab.';
    if (status === 'version') return 'Version mismatch — reload the page.';
    if (status === 'lost') return 'Disconnected — reload to rejoin.';
    if (status === 'playing') {
      const count = latest && latest.players ? latest.players.length : 0;
      let text = `You are ${you} — players ${count}`;
      if (delay !== null) text += ` — delay ${delay} ms`;
      return text;
    }
    return 'Connecting…';
  }

  function updateHud() {
    hud.textContent = hudText();
  }

  function sendCurrent() {
    const now = keyboard.current().me;
    if (lastSent === null || now.left !== lastSent.left || now.right !== lastSent.right || now.jump !== lastSent.jump) {
      lastSent = now;
      net.sendInput(now);
    }
  }

  function onWelcome(message) {
    you = message.you;
    level = message.level;
    status = 'playing';
    const held = keyboard.current().me;
    lastSent = held;
    if (held.left || held.right || held.jump) net.sendInput(held);
    updateHud();
  }

  function onState(message) {
    latest = message;
    updateHud();
  }

  function onFull() {
    status = 'full';
    updateHud();
  }

  function onError(message) {
    if (message.reason === 'version') {
      status = 'version';
      updateHud();
    }
  }

  function onPong(message) {
    delay = Math.round(window.performance.now() - message.id);
    updateHud();
  }

  function onClose() {
    if (status !== 'full' && status !== 'version') status = 'lost';
    updateHud();
  }

  const net = createNetClient({ WebSocketImpl, url, handlers: { onWelcome, onState, onFull, onError, onPong, onClose } });

  function onKeyDown(event) {
    if (event.code === RESET_KEY) {
      if (!event.repeat) net.sendReset();
      event.preventDefault();
      return;
    }
    if (keyboard.keyDown(event.code)) {
      event.preventDefault();
      sendCurrent();
    }
  }

  function onKeyUp(event) {
    if (keyboard.keyUp(event.code)) sendCurrent();
  }

  function onBlur() {
    keyboard.releaseAll();
    sendCurrent();
  }

  function onVisibility() {
    if (window.document.hidden) {
      keyboard.releaseAll();
      sendCurrent();
    }
  }

  function frame() {
    if (stopped) return;
    if (level !== null && latest !== null) render(ctx, level, latest, { you });
    frameId = window.requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.document.addEventListener('visibilitychange', onVisibility);
  frameId = window.requestAnimationFrame(frame);
  const pingTimer = window.setInterval(() => net.ping(window.performance.now()), 1000);
  updateHud();

  return {
    stop: () => {
      stopped = true;
      net.close();
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      window.clearInterval(pingTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
