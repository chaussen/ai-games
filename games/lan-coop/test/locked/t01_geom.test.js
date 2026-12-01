// LOCKED. T01: rectangle helpers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, overlapX, overlapY, isOnTopOf, isDirectlyAhead } from '../../src/shared/geom.js';

const r = (x, y, w = 100, h = 100) => ({ x, y, w, h });

test('overlaps is true when areas share space', () => {
  assert.equal(overlaps(r(0, 0), r(50, 50)), true);
  assert.equal(overlaps(r(0, 0), r(99, 99)), true);
  assert.equal(overlaps(r(0, 0, 300, 300), r(100, 100)), true);
});

test('touching edges or corners is NOT overlap', () => {
  assert.equal(overlaps(r(0, 0), r(100, 0)), false);
  assert.equal(overlaps(r(0, 0), r(0, 100)), false);
  assert.equal(overlaps(r(0, 0), r(100, 100)), false);
});

test('overlapX and overlapY give the shared length, never negative', () => {
  assert.equal(overlapX(r(0, 0), r(70, 500)), 30);
  assert.equal(overlapX(r(0, 0), r(100, 0)), 0);
  assert.equal(overlapX(r(0, 0), r(900, 0)), 0);
  assert.equal(overlapY(r(0, 0), r(500, 60)), 40);
  assert.equal(overlapY(r(0, 900), r(0, 0)), 0);
  assert.equal(overlapX(r(0, 0, 500), r(100, 0, 50)), 50);
});

test('isOnTopOf needs exact contact AND horizontal overlap', () => {
  assert.equal(isOnTopOf(r(0, 0), r(0, 100)), true);
  assert.equal(isOnTopOf(r(0, 0), r(99, 100)), true);
  assert.equal(isOnTopOf(r(0, 0), r(100, 100)), false, 'corner contact does not count');
  assert.equal(isOnTopOf(r(0, 0), r(0, 101)), false, 'a 1 unit gap does not count');
  assert.equal(isOnTopOf(r(0, 100), r(0, 0)), false, 'order matters');
});

test('isDirectlyAhead needs exact side contact AND vertical overlap', () => {
  assert.equal(isDirectlyAhead(r(0, 0), r(100, 0), 1), true);
  assert.equal(isDirectlyAhead(r(0, 0), r(100, 99), 1), true);
  assert.equal(isDirectlyAhead(r(0, 0), r(100, 100), 1), false);
  assert.equal(isDirectlyAhead(r(0, 0), r(101, 0), 1), false);
  assert.equal(isDirectlyAhead(r(100, 0), r(0, 0), -1), true);
  assert.equal(isDirectlyAhead(r(0, 0), r(100, 0), -1), false);
});
