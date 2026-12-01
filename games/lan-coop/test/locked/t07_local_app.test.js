// LOCKED. T07: drawing and the one-computer test page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RENDER_SCALE, WALK_SPEED } from '../../src/shared/constants.js';
import { snapshot } from '../../src/shared/sim.js';
import { render, CHAR_COLORS } from '../../src/client/render.js';
import { startLocal } from '../../src/client/local-app.js';
import { fakeContext, fakeCanvas, fakeWindow } from './fakes.js';
import { makeLevel, makeWorld, box, rect, GROUND } from './helpers.js';

const scene = () => ({
  chars: [[200, GROUND], [900, GROUND]],
  solids: [rect('ledge', 2000, 1000, 300, 60)],
  boxes: [box('b', 1200, 1600), box('h', 1500, 1580, 2, 200, 120)],
  plates: [rect('a', 400, 1690, 120, 10)],
  platforms: [{ id: 'p', w: 300, h: 40, from: { x: 2500, y: 1660 }, to: { x: 2500, y: 1200 }, speed: 4, plates: ['a'] }],
});
const scaled = (r) => [r.x, r.y, r.w, r.h].map((v) => v * RENDER_SCALE);
const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.001);
const fillOf = (ctx, r) => ctx.calls.find((c) => c.op === 'fillRect' && near(c.args, scaled(r)));
const texts = (ctx) => ctx.calls.filter((c) => c.op === 'fillText').map((c) => String(c.args[0]));

test('render clears the canvas, then draws every object at the right place', () => {
  const world = makeWorld(scene());
  const ctx = fakeContext();
  render(ctx, world.level, snapshot(world));
  assert.deepEqual(ctx.calls.find((c) => c.op === 'fillRect').args, [0, 0, 1280, 720]);
  const shot = snapshot(world);
  for (const item of [...world.level.solids, ...shot.platforms, ...shot.plates, ...shot.boxes, ...shot.chars]) {
    assert.ok(fillOf(ctx, item), `missing fillRect for ${item.id}`);
  }
});

test('each character has its own colour', () => {
  assert.equal(new Set(CHAR_COLORS).size, 4);
  const world = makeWorld(scene());
  const ctx = fakeContext();
  render(ctx, world.level, snapshot(world));
  assert.equal(fillOf(ctx, world.chars[0]).fillStyle, CHAR_COLORS[0]);
  assert.equal(fillOf(ctx, world.chars[1]).fillStyle, CHAR_COLORS[1]);
});

test('a pressed plate looks different, and a heavy box shows its weight', () => {
  const world = makeWorld(scene());
  const shot = snapshot(world);
  const off = fakeContext();
  render(off, world.level, shot);
  const on = fakeContext();
  render(on, world.level, { ...shot, plates: [{ ...shot.plates[0], pressed: true }] });
  assert.notEqual(fillOf(on, shot.plates[0]).fillStyle, fillOf(off, shot.plates[0]).fillStyle);
  assert.ok(texts(off).includes('2'));
});

test('your own character is marked YOU, and only yours', () => {
  const world = makeWorld(scene());
  const mine = fakeContext();
  render(mine, world.level, snapshot(world), { you: 'c2' });
  assert.equal(texts(mine).filter((t) => t === 'YOU').length, 1);
  const outline = mine.calls.find((c) => c.op === 'strokeRect');
  assert.ok(Math.abs(outline.args[0] - 900 * RENDER_SCALE) <= 4, 'outline belongs around c2');
  const nobody = fakeContext();
  render(nobody, world.level, snapshot(world));
  assert.equal(texts(nobody).includes('YOU'), false);
});

test('render never changes the state it is given', () => {
  const world = makeWorld(scene());
  const shot = snapshot(world);
  const copy = JSON.stringify(shot);
  render(fakeContext(), world.level, shot, { you: 'c1' });
  assert.equal(JSON.stringify(shot), copy);
});

function boot() {
  const window = fakeWindow();
  const canvas = fakeCanvas();
  const app = startLocal({ window, canvas, levelData: makeLevel(scene()) });
  const frames = (n, ms) => { for (let i = 0; i < n; i++) window.frame(ms); };
  frames(1);
  return { window, canvas, app, frames, c: (id) => app.getWorld().chars.find((c) => c.id === id) };
}

test('local app: runs at 60 ticks per second and draws every frame', () => {
  const { app, frames, canvas } = boot();
  assert.equal(app.getWorld().tick, 0, 'the first frame only starts the clock');
  frames(60);
  assert.ok(Math.abs(app.getWorld().tick - 60) <= 1);
  const before = canvas.context.calls.length;
  frames(1);
  assert.ok(canvas.context.calls.length > before);
});

test('local app: a 144 Hz screen does not run the game faster', () => {
  const { app, frames } = boot();
  frames(144, 1000 / 144);
  assert.ok(Math.abs(app.getWorld().tick - 60) <= 1, `tick ${app.getWorld().tick}`);
});

test('local app: both key sets move their own character', () => {
  const { window, app, frames, c } = boot();
  window.key('keydown', 'KeyD');
  window.key('keydown', 'ArrowLeft');
  frames(20);
  assert.equal(c('c1').x, 200 + app.getWorld().tick * WALK_SPEED);
  assert.equal(c('c2').x, 900 - app.getWorld().tick * WALK_SPEED);
});

test('local app: game keys do not scroll the page, other keys are left alone', () => {
  const { window } = boot();
  assert.equal(window.key('keydown', 'ArrowUp').prevented, true);
  assert.equal(window.key('keydown', 'KeyZ').prevented, false);
});

test('local app: a tap between frames still jumps, even across a frame with no tick', () => {
  const { window, frames, c } = boot();
  window.key('keydown', 'KeyW');
  window.key('keyup', 'KeyW');
  window.frame(2);
  frames(2);
  assert.ok(c('c1').y < GROUND);
});

test('local app: losing focus releases all keys', () => {
  for (const lose of [(w) => w.emit('blur'), (w) => { w.document.hidden = true; w.document.emit('visibilitychange'); }]) {
    const { window, frames, c } = boot();
    window.key('keydown', 'KeyD');
    lose(window);
    frames(10);
    assert.equal(c('c1').x, 200);
  }
});

test('local app: R resets the level', () => {
  const { window, app, frames, c } = boot();
  window.key('keydown', 'KeyD');
  frames(20);
  window.key('keyup', 'KeyD');
  window.key('keydown', 'KeyR');
  assert.equal(c('c1').x, 200);
  assert.equal(app.getWorld().tick, 0);
});

test('local app: stop() ends the loop and removes listeners', () => {
  const { window, app, frames } = boot();
  app.stop();
  const tick = app.getWorld().tick;
  frames(10);
  assert.equal(app.getWorld().tick, tick);
  assert.equal(window.pendingFrames(), 0);
  assert.equal(window.count() + window.document.count(), 0);
});
