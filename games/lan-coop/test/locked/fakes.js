// LOCKED. Fake browser pieces so browser code can be tested in Node.
export function fakeContext() {
  const calls = [];
  const ctx = { calls, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '' };
  for (const op of ['fillRect', 'strokeRect', 'fillText', 'clearRect', 'beginPath', 'rect', 'fill', 'stroke', 'save', 'restore']) {
    ctx[op] = (...args) => calls.push({ op, args, fillStyle: ctx.fillStyle, strokeStyle: ctx.strokeStyle });
  }
  return ctx;
}

export function fakeCanvas() {
  const context = fakeContext();
  return { width: 1280, height: 720, context, getContext: () => context };
}

function emitter() {
  const map = new Map();
  return {
    addEventListener(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); },
    removeEventListener(type, fn) { map.get(type)?.delete(fn); },
    emit(type, event = {}) { for (const fn of [...(map.get(type) ?? [])]) fn(event); },
    count() { return [...map.values()].reduce((n, set) => n + set.size, 0); },
  };
}

export function fakeWindow() {
  const win = emitter();
  const doc = emitter();
  doc.hidden = false;
  let frameId = 0;
  let time = 1000;
  let frames = new Map();
  let intervalId = 0;
  const intervals = new Map();
  return Object.assign(win, {
    document: doc,
    performance: { now: () => time },
    requestAnimationFrame(fn) { frames.set(++frameId, fn); return frameId; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setInterval(fn, ms) { intervals.set(++intervalId, { fn, ms }); return intervalId; },
    clearInterval(id) { intervals.delete(id); },
    pendingFrames: () => frames.size,
    intervals,
    /** advance the clock and run the frame callbacks that were waiting */
    frame(ms = 1000 / 60) {
      time += ms;
      const due = frames;
      frames = new Map();
      for (const fn of due.values()) fn(time);
    },
    advanceClock(ms) { time += ms; },
    key(type, code, extra = {}) {
      const event = { code, repeat: false, prevented: false, preventDefault() { event.prevented = true; }, ...extra };
      win.emit(type, event);
      return event;
    },
  });
}

/** A fake browser WebSocket. `FakeSocket.last` is the most recently created one. */
export function fakeSocketClass() {
  return class FakeSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 3;
    static last = null;
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      this.listeners = new Map();
      FakeSocket.last = this;
    }
    addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn); }
    emit(type, event = {}) { for (const fn of this.listeners.get(type) ?? []) fn(event); }
    send(text) {
      if (this.readyState !== 1) throw new Error('send() called while the socket is not open');
      this.sent.push(JSON.parse(text));
    }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.emit('close'); }
    // controls for tests
    serverOpen() { this.readyState = 1; this.emit('open'); }
    serverSends(message) { this.emit('message', { data: typeof message === 'string' ? message : JSON.stringify(message) }); }
    serverCloses() { this.readyState = 3; this.emit('close'); }
  };
}
