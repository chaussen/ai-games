// T05 hardening: tapping jump every second tick never rises higher than a single jump.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_SPEED } from '../../src/shared/constants.js';
import { makeWorld, ch, run } from '../../test/locked/helpers.js';

const APEX = (JUMP_SPEED * (JUMP_SPEED + 1)) / 2; // one jump's total height

test('tapping jump every second tick never beats one jump', () => {
  const world = makeWorld();
  let peak = 999999;
  for (let i = 0; i < 600; i++) {
    run(world, 1, { c1: { jump: i % 2 === 0 } });
    if (ch(world, 'c1').y < peak) peak = ch(world, 'c1').y;
  }
  assert.ok(peak >= 1600 - APEX, `went higher than one jump: peak ${peak}`);
});
