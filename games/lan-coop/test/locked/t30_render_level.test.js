// LOCKED. T30: drawing the key, the door, falls and the finish. SPEC §16 (and §8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RENDER_SCALE } from '../../src/shared/constants.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot } from '../../src/shared/sim.js';
import { render } from '../../src/client/render.js';
import { startLocal } from '../../src/client/local-app.js';
import { fakeContext, fakeCanvas, fakeWindow } from './fakes.js';
import { makeLevel, rect, box, GROUND } from './helpers.js';

const KEY = { x: 1000, y: 1300, w: 60, h: 60 };
const DOOR = { x: 2800, y: 1400, w: 200, h: 200 };
const level = parseLevel(makeLevel({
  chars: [[200, GROUND], [900, GROUND]], key: { ...KEY }, door: { ...DOOR },
  boxes: [box('b', 1500, 1600)], plates: [rect('p', 400, 1690, 120, 10)],
}));
const scaled = (r) => [r.x, r.y, r.w, r.h].map((v) => v * RENDER_SCALE);
const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.001);
const fillIndex = (ctx, r) => ctx.calls.findIndex((c) => c.op === 'fillRect' && near(c.args, scaled(r)));
const texts = (ctx) => ctx.calls.filter((c) => c.op === 'fillText').map((c) => String(c.args[0]));
const draw = (state, options) => { const ctx = fakeContext(); render(ctx, level, state, options); return ctx; };
const shot = () => snapshot(createWorld(level));

test('the door is drawn after the plates and before boxes and characters', () => {
  const state = shot();
  const ctx = draw(state);
  const door = fillIndex(ctx, DOOR);
  assert.ok(door > 0, 'missing fillRect for the door');
  assert.ok(fillIndex(ctx, state.plates[0]) < door);
  assert.ok(door < fillIndex(ctx, state.boxes[0]));
  for (const c of state.chars) assert.ok(door < fillIndex(ctx, c), `door before ${c.id}`);
});

test('the key at home is drawn after the characters, in a colour unlike the door', () => {
  const state = shot();
  const ctx = draw(state);
  const key = fillIndex(ctx, KEY);
  assert.ok(key > 0, 'missing fillRect for the key');
  for (const c of state.chars) assert.ok(fillIndex(ctx, c) < key, `key after ${c.id}`);
  assert.notEqual(ctx.calls[key].fillStyle, ctx.calls[fillIndex(ctx, DOOR)].fillStyle);
});

test('a carried key is drawn centred above its carrier, not at home', () => {
  const state = { ...shot(), key: { ...KEY, carrier: 'c2' } };
  const c2 = state.chars[1];
  const ctx = draw(state);
  assert.equal(fillIndex(ctx, KEY), -1, 'not at home');
  const above = { x: c2.x + Math.floor((c2.w - KEY.w) / 2), y: c2.y - KEY.h, w: KEY.w, h: KEY.h };
  assert.ok(fillIndex(ctx, above) > fillIndex(ctx, c2), 'above c2, drawn after it');
});

test('out characters are not drawn and never get the YOU mark', () => {
  const full = shot();
  const state = { ...full, chars: full.chars.filter((c) => c.id !== 'c2'), out: [{ id: 'c2', kind: 'char', back: 120 }] };
  const ctx = draw(state, { you: 'c2' });
  assert.equal(fillIndex(ctx, full.chars[1]), -1);
  assert.equal(texts(ctx).includes('YOU'), false);
  assert.equal(ctx.calls.some((c) => c.op === 'strokeRect'), false);
});

test('a finished level says so; an unfinished one does not', () => {
  assert.ok(texts(draw({ ...shot(), finished: true })).some((t) => t.includes('Level complete')));
  assert.equal(texts(draw(shot())).some((t) => t.includes('Level complete')), false);
});

test('a P2 state (no key, out or finished) draws exactly as before', () => {
  const p2Level = parseLevel(makeLevel({ chars: [[200, GROUND], [900, GROUND]], boxes: [box('b', 1500, 1600)] }));
  const full = snapshot(createWorld(p2Level));
  const { out, key, finished, ...old } = full;
  const a = fakeContext();
  render(a, p2Level, old, { you: 'c1' });
  const b = fakeContext();
  render(b, p2Level, full, { you: 'c1' });
  assert.deepEqual(a.calls, b.calls);
  assert.equal(a.calls.filter((c) => c.op === 'fillRect').length, 1 + 1 + 1 + 2, 'background, floor, box, two characters');
});

test('render never changes the state, with a carried key either', () => {
  const state = { ...shot(), key: { ...KEY, carrier: 'c1' }, finished: true };
  const copy = JSON.stringify(state);
  draw(state, { you: 'c1' });
  assert.equal(JSON.stringify(state), copy);
});

test('local page: the testbed runs; a fall, then R brings everyone back', () => {
  const window = fakeWindow();
  const canvas = fakeCanvas();
  const levelData = JSON.parse(readFileSync(new URL('../../levels/testbed.json', import.meta.url), 'utf8'));
  const app = startLocal({ window, canvas, levelData });
  window.frame();
  window.key('keydown', 'ArrowRight');
  const fell = () => app.getWorld().out.some((o) => o.id === 'c2');
  for (let i = 0; i < 240 && !fell(); i++) window.frame();
  assert.ok(fell(), 'c2 pushed box1 into the pit and walked in after it');
  window.key('keyup', 'ArrowRight');
  window.key('keydown', 'KeyR');
  assert.deepEqual(app.getWorld().out, []);
  assert.deepEqual(app.getWorld().chars.map((c) => [c.id, c.x]), [['c1', 150], ['c2', 300]]);
  canvas.context.calls.length = 0;
  window.frame();
  assert.ok(fillIndex(canvas.context, levelData.key) > 0, 'the key is drawn on the local page');
  app.stop();
});
