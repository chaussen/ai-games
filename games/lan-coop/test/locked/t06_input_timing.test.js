// LOCKED. T06: input latch, fixed-rate stepper and keyboard mapping.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInputLatch } from '../../src/shared/input.js';
import { createStepper } from '../../src/shared/stepper.js';
import { createKeyboard, LOCAL_BINDINGS, LAN_BINDINGS, RESET_KEY } from '../../src/client/keyboard.js';

const input = (left = false, right = false, jump = false) => ({ left, right, jump });

test('latch: starts neutral and repeats held keys', () => {
  const latch = createInputLatch();
  assert.deepEqual(latch.take(), input());
  latch.set(input(false, true, false));
  assert.deepEqual(latch.take(), input(false, true));
  assert.deepEqual(latch.take(), input(false, true));
});

test('latch: a tap between two takes is reported exactly once', () => {
  const latch = createInputLatch();
  latch.set(input(false, false, true));
  latch.set(input());
  assert.deepEqual(latch.take(), input(false, false, true));
  assert.deepEqual(latch.take(), input());
  latch.set(input(true));
  latch.set(input());
  assert.deepEqual(latch.take(), input(true));
  assert.deepEqual(latch.take(), input());
});

test('latch: a key released after a take is not reported again', () => {
  const latch = createInputLatch();
  latch.set(input(false, true));
  latch.take();
  latch.set(input());
  assert.deepEqual(latch.take(), input());
});

test('latch: only real true counts, and clear forgets everything', () => {
  const latch = createInputLatch();
  latch.set({ left: 1, right: 'true', jump: {} });
  assert.deepEqual(latch.take(), input());
  latch.set(undefined);
  assert.deepEqual(latch.take(), input());
  latch.set(input(true, false, true));
  latch.clear();
  assert.deepEqual(latch.take(), input());
});

function drive(frameMs, frames, options) {
  const stepper = createStepper(options);
  let ticks = 0;
  for (let i = 0; i < frames; i++) ticks += stepper.advance(frameMs);
  return ticks;
}

test('stepper: 10 seconds give 600 ticks on 30, 60, 75 and 144 Hz screens', () => {
  for (const hz of [30, 60, 75, 144]) {
    const ticks = drive(1000 / hz, hz * 10);
    assert.ok(Math.abs(ticks - 600) <= 1, `${hz} Hz gave ${ticks}`);
  }
});

test('stepper: after a long freeze it runs at most maxTicks and drops the rest', () => {
  const stepper = createStepper();
  assert.equal(stepper.advance(60000), 5);
  assert.equal(stepper.advance(0), 0);
  assert.equal(stepper.advance(1000 / 60 + 0.001), 1);
});

test('stepper: ignores impossible times', () => {
  const stepper = createStepper();
  for (const bad of [-100, NaN, Infinity, undefined]) assert.equal(stepper.advance(bad), 0);
  assert.equal(stepper.advance(17), 1);
});

test('stepper: options are honoured', () => {
  assert.equal(createStepper({ tickMs: 10, maxTicks: 100 }).advance(255), 25);
});

test('keyboard: local bindings give two separate characters', () => {
  const keys = createKeyboard(LOCAL_BINDINGS);
  assert.equal(keys.keyDown('KeyD'), true);
  assert.equal(keys.keyDown('ArrowLeft'), true);
  assert.equal(keys.keyDown('KeyZ'), false);
  assert.deepEqual(keys.take(), { c1: input(false, true), c2: input(true) });
  keys.keyUp('KeyD');
  keys.keyDown('KeyW');
  keys.keyDown('ArrowUp');
  assert.deepEqual(keys.take(), { c1: input(false, false, true), c2: input(true, false, true) });
  assert.equal(keys.keyUp('KeyZ'), false);
});

test('keyboard: exact local and LAN bindings', () => {
  assert.deepEqual(LOCAL_BINDINGS, {
    c1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'] },
    c2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'] },
  });
  assert.deepEqual(LAN_BINDINGS, {
    me: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp', 'Space'] },
  });
  assert.equal(RESET_KEY, 'KeyR');
});

test('keyboard: two keys for one action', () => {
  const keys = createKeyboard(LAN_BINDINGS);
  keys.keyDown('KeyA');
  keys.keyDown('ArrowLeft');
  keys.keyUp('KeyA');
  assert.equal(keys.current().me.left, true);
  keys.keyUp('ArrowLeft');
  assert.equal(keys.current().me.left, false);
});

test('keyboard: taps survive until take, current() shows only held keys', () => {
  const keys = createKeyboard(LOCAL_BINDINGS);
  keys.keyDown('KeyW');
  keys.keyUp('KeyW');
  assert.equal(keys.current().c1.jump, false);
  assert.equal(keys.take().c1.jump, true);
  assert.equal(keys.take().c1.jump, false);
});

test('keyboard: auto-repeat is harmless and releaseAll clears everything', () => {
  const keys = createKeyboard(LOCAL_BINDINGS);
  keys.keyDown('KeyD');
  keys.keyDown('KeyD');
  keys.keyDown('ArrowUp');
  keys.releaseAll();
  assert.deepEqual(keys.take(), { c1: input(), c2: input() });
  assert.deepEqual(keys.current(), { c1: input(), c2: input() });
});
