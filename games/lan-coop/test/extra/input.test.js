// T06 hardening: 10000 random key events; current() always equals a simple held-code model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKeyboard, LOCAL_BINDINGS } from '../../src/client/keyboard.js';

test('current() matches a plain held-code model over 10000 random events', () => {
  // Deterministic PRNG so this can be replayed.
  let a = 12345;
  const rnd = () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };

  const codes = ['KeyA', 'KeyD', 'KeyW', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyZ'];
  const keys = createKeyboard(LOCAL_BINDINGS);
  const model = new Set();

  const expected = () => {
    const has = (arr) => arr.some((c) => model.has(c));
    return {
      c1: { left: has(['KeyA']), right: has(['KeyD']), jump: has(['KeyW']) },
      c2: { left: has(['ArrowLeft']), right: has(['ArrowRight']), jump: has(['ArrowUp']) },
    };
  };

  for (let i = 0; i < 10000; i++) {
    const code = codes[Math.floor(rnd() * codes.length)];
    const r = rnd();
    if (r < 0.45) {
      keys.keyDown(code);
      model.add(code);
    } else if (r < 0.9) {
      keys.keyUp(code);
      model.delete(code);
    } else {
      keys.take();
    }
    assert.deepEqual(keys.current(), expected(), `event ${i} on ${code}`);
  }
});
