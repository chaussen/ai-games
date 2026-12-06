// The page each LAN player sees. Task T22; hold-to-reset and the level HUD per SPEC §17.
// Must be importable in Node: never touch window/document at the top level of this file.

import { createKeyboard, LAN_BINDINGS, RESET_KEY } from './keyboard.js';
import { TICK_HZ, RESET_HOLD_MS } from '../shared/constants.js';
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
  // SPEC §17: R is held for RESET_HOLD_MS before it resets; the hold lives between events.
  let holdStart = null;
  let holdSent = false;

  /** How long until the character you fell out with comes back (§17). */
  function fallText() {
    if (!latest || !latest.out) return null;
    for (const body of latest.out) {
      if (body.kind !== 'char' || body.id !== you) continue;
      const left = Math.max(1, Math.ceil((body.back - latest.tick) / TICK_HZ));
      return `You fell — back in ${left} s`;
    }
    return null;
  }

  function hudText() {
    if (status === 'full') return 'Game is full — close this tab.';
    if (status === 'version') return 'Version mismatch — reload the page.';
    if (status === 'lost') return 'Disconnected — reload to rejoin.';
    if (status === 'playing') {
      const count = latest && latest.players ? latest.players.length : 0;
      let text = `You are ${you} — players ${count}`;
      if (delay !== null) text += ` — delay ${delay} ms`;
      const fall = fallText();
      if (fall !== null) text += ` — ${fall}`;
      if (holdStart !== null && !holdSent) text += ' — Keep holding R';
      if (latest && latest.finished) text += ' — Level complete';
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
      // A press only starts a hold; the frame sends once the hold has lasted RESET_HOLD_MS.
      if (!event.repeat) {
        holdStart = window.performance.now();
        holdSent = false;
      }
      event.preventDefault();
      updateHud();
      return;
    }
    if (keyboard.keyDown(event.code)) {
      event.preventDefault();
      sendCurrent();
    }
  }

  function onKeyUp(event) {
    if (event.code === RESET_KEY) {
      holdStart = null;
      updateHud();
      return;
    }
    if (keyboard.keyUp(event.code)) sendCurrent();
  }

  function onBlur() {
    keyboard.releaseAll();
    sendCurrent();
    holdStart = null;
    updateHud();
  }

  function onVisibility() {
    if (window.document.hidden) {
      keyboard.releaseAll();
      sendCurrent();
      holdStart = null;
      updateHud();
    }
  }

  function frame() {
    if (stopped) return;
    if (holdStart !== null && !holdSent && window.performance.now() - holdStart >= RESET_HOLD_MS) {
      holdSent = true;
      net.sendReset();
    }
    if (level !== null && latest !== null) render(ctx, level, latest, { you });
    updateHud();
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
