// LOCKED. T17: the playground level plus whole-game stress tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step, snapshot, resetWorld, addCharacter, removeCharacter } from '../../src/shared/sim.js';
import { ch, run, R, L, assertSane, randomInputs, prng, seedCount } from './helpers.js';

const data = JSON.parse(readFileSync(new URL('../../levels/playground.json', import.meta.url), 'utf8'));
const level = parseLevel(data);
const FLOOR = 1700;
const IDS = ['c1', 'c2', 'c3', 'c4'];
const still = (w) => JSON.stringify({ ...snapshot(w), tick: 0 });

test('playground has the pieces the design asks for', () => {
  assert.deepEqual([level.width, level.height, level.minCharacters, level.maxCharacters], [3200, 1800, 2, 4]);
  for (const height of [100, 200, 300]) assert.ok(level.solids.some((s) => s.y === FLOOR - height && s.y + s.h === FLOOR), `ledge ${height} high`);
  assert.ok(level.boxes.filter((b) => b.weight === 1).length >= 2, 'two light boxes');
  assert.ok(level.boxes.some((b) => b.weight === 2), 'one heavy box');
  assert.ok(level.platforms.some((p) => p.plates.length > 0 && p.from.x === p.to.x), 'a lift linked to a plate');
});

test('playground: nothing moves until someone does something', () => {
  const world = createWorld(level);
  const start = still(world);
  run(world, 600);
  assert.equal(still(world), start);
});

test('playground: one on the plate sends the other up the lift', () => {
  const world = createWorld(level);
  const lift = world.platforms.find((p) => level.platforms.find((q) => q.id === p.id).plates.length > 0);
  const plateData = world.plates.find((p) => level.platforms.find((q) => q.id === lift.id).plates.includes(p.id));
  Object.assign(ch(world, 'c1'), { x: plateData.x, y: FLOOR - 100 });
  Object.assign(ch(world, 'c2'), { x: lift.x + 50, y: lift.y - 100 });
  const goal = level.platforms.find((p) => p.id === lift.id).to.y;
  run(world, 600);
  assert.equal(world.platforms.find((p) => p.id === lift.id).y, goal);
  assert.equal(ch(world, 'c2').y, goal - 100);
});

test('same inputs give exactly the same game', () => {
  const frames = randomInputs(77, IDS, 1500);
  const a = createWorld(level, { ids: IDS });
  const b = createWorld(level, { ids: IDS });
  frames.forEach((frame, t) => {
    step(a, frame);
    step(b, JSON.parse(JSON.stringify(frame)));
    assert.deepEqual(snapshot(a), snapshot(b), `tick ${t + 1}`);
  });
});

test('copying a world through JSON does not change how it plays', () => {
  const frames = randomInputs(78, IDS, 600);
  const a = createWorld(level, { ids: IDS });
  let b = createWorld(level, { ids: IDS });
  for (const frame of frames) {
    step(a, frame);
    b = JSON.parse(JSON.stringify(b));
    step(b, frame);
  }
  assert.deepEqual(snapshot(a), snapshot(b));
});

test('long random four-character games never break the physics', () => {
  for (let seed = 1; seed <= seedCount(20); seed++) {
    const world = createWorld(level, { ids: IDS });
    const frames = randomInputs(seed, IDS, 1500);
    run(world, frames.length, (i) => frames[i]);
    run(world, 600);
    const rest = still(world);
    run(world, 60);
    assert.equal(still(world), rest, `seed ${seed}: the world never settles`);
  }
});

test('crowded play with characters joining and leaving never breaks the physics', () => {
  const small = parseLevel({
    name: 'crowd', width: 1200, height: 900, minCharacters: 1, maxCharacters: 4,
    spawns: [{ x: 100, y: 600 }, { x: 300, y: 600 }, { x: 500, y: 600 }, { x: 700, y: 600 }],
    solids: [{ id: 'floor', x: 0, y: 800, w: 1200, h: 100 }, { id: 'shelf', x: 0, y: 450, w: 300, h: 40 }],
    boxes: [{ id: 'b1', x: 900, y: 700, w: 100, h: 100, weight: 1 }, { id: 'h1', x: 1000, y: 680, w: 200, h: 120, weight: 2 }],
    plates: [{ id: 'a', x: 420, y: 790, w: 150, h: 10 }],
    platforms: [{ id: 'p', w: 200, h: 40, from: { x: 300, y: 760 }, to: { x: 300, y: 450 }, speed: 6, plates: ['a'] }],
  });
  for (let seed = 1; seed <= seedCount(20); seed++) {
    const random = prng(seed * 31);
    let world = createWorld(small, { ids: IDS });
    randomInputs(seed, IDS, 1500).forEach((frame, t) => {
      if (random() < 0.01) {
        const id = IDS[Math.floor(random() * 4)];
        if (world.chars.some((c) => c.id === id)) removeCharacter(world, id);
        else addCharacter(world, id);
        assertSane(world, `seed ${seed} roster change at ${t}:`);
      }
      if (random() < 0.002) world = resetWorld(world);
      step(world, frame);
      assertSane(world, `seed ${seed}:`);
    });
  }
});

test('squeezing everyone into a corner is safe', () => {
  const world = createWorld(level, { ids: IDS });
  run(world, 400, { c1: L, c2: L, c3: L, c4: L });
  run(world, 400, { c1: R, c2: L, c3: R, c4: L });
});
