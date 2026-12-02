// The one-computer test page. Task T07. Contract: docs/SPEC.md section 8.
// Must be importable in Node: never touch window/document at the top level of this file.

import { parseLevel } from '../shared/level.js';
import { createWorld, resetWorld, step, snapshot } from '../shared/sim.js';
import { createStepper } from '../shared/stepper.js';
import { createKeyboard, LOCAL_BINDINGS, RESET_KEY } from './keyboard.js';
import { render } from './render.js';

/** Returns { getWorld(), stop() }. */
export function startLocal({ window, canvas, levelData }) {
  const level = parseLevel(levelData);
  let world = createWorld(level);
  const keyboard = createKeyboard(LOCAL_BINDINGS);
  const stepper = createStepper();
  const ctx = canvas.getContext('2d');

  const you = 'c1';
  let lastTime = null;
  let frameId = null;
  let running = true;

  function draw() {
    render(ctx, level, snapshot(world), { you });
  }

  function onKeyDown(event) {
    const bound = keyboard.keyDown(event.code);
    if (event.code === RESET_KEY) {
      if (!event.repeat) world = resetWorld(world);
      event.preventDefault();
      return;
    }
    if (bound) event.preventDefault();
  }

  function onKeyUp(event) {
    keyboard.keyUp(event.code);
  }

  function onBlur() {
    keyboard.releaseAll();
  }

  function onVisibility(event) {
    if (window.document.hidden) keyboard.releaseAll();
  }

  function frame(now) {
    if (!running) return;
    if (lastTime === null) {
      lastTime = now;
    } else {
      const ticks = stepper.advance(now - lastTime);
      for (let i = 0; i < ticks; i++) world = step(world, keyboard.take());
      draw();
      lastTime = now;
    }
    frameId = window.requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.document.addEventListener('visibilitychange', onVisibility);
  frameId = window.requestAnimationFrame(frame);

  return {
    getWorld: () => world,
    stop: () => {
      running = false;
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
