// T07 hardening: hold D, lose focus (blur), come back -> the character must not keep walking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startLocal } from '../../src/client/local-app.js';
import { fakeWindow, fakeCanvas } from '../../test/locked/fakes.js';
import { makeLevel, rect, GROUND } from '../../test/locked/helpers.js';

test('losing focus stops a held key from auto-walking on return', () => {
  const window = fakeWindow();
  const canvas = fakeCanvas();
  const app = startLocal({ window, canvas, levelData: makeLevel({ chars: [[500, GROUND]] }) });
  window.key('keydown', 'KeyD'); // hold right
  window.emit('blur');           // click another window -> blur
  for (let i = 0; i < 10; i++) window.frame(1000 / 60); // come back, frames run with no keys held
  const c1 = app.getWorld().chars.find((c) => c.id === 'c1');
  assert.equal(c1.x, 500, 'character did not keep walking after focus loss');
});
