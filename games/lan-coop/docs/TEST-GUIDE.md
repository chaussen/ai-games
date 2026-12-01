# Test guide (locked)

## How to run

| Command | Use it for | Counts as proof? |
|---|---|---|
| `node --test --test-name-pattern="…" test/locked/<file>` | one rung | no |
| `npm run check -- T05 --only` | your task's tests | no |
| `npm run check -- T05` | rules + every test up to T05 + `test/extra/` | **yes** |
| `npm run stress -- T12` | the same with 100 random games per random test (several minutes) | yes, for hardening |

`check` stops at the first failing file. Fix that first.

Change the number of random games: set the environment variable `FUZZ_SEEDS` (bash: `FUZZ_SEEDS=40 npm run check -- T12`; PowerShell: `$env:FUZZ_SEEDS=40`).

## Reading a failure

1. Find the test name after `✖`.
2. Open the test file and read that test. It is short. It says exactly what the game must do.
3. `actual` is what your code gave. `expected` is what it should give.
4. `test timed out after 60000ms` almost always means a loop in your code never ends. Look for a `while` whose condition can stay true (a body that is blocked but still has distance left).
5. Positions are in simulation units: 100 = one character. `y` grows downward, so a **smaller y is higher**. On the standard test floor a standing character has `y = 1600`.

## Test helpers (`test/locked/helpers.js`)

| Helper | What it does |
|---|---|
| `makeWorld({chars, solids, boxes, plates, platforms, floor, width, height})` | builds a small world; `chars` is a list of `[x, y]` for `c1`, `c2`, … |
| `rect(id,x,y,w,h)`, `box(id,x,y,weight,w,h)` | shorthand |
| `run(world, ticks, inputs)` | steps; `inputs` may be a function of the step number; **checks for overlaps after every tick** |
| `R, L, J, RJ, LJ` | key sets |
| `ch, bx, pf, plate` | look up by id |
| `assertSane(world)` | nothing overlaps, nothing outside, all integers |
| `randomInputs(seed, ids, ticks)` | repeatable random play |
| `assertMirrors(level, frames, label)` | the left-right flipped world must behave as the mirror image |

## Your own tests

Put them in `test/extra/`, ending in `.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, ch, run, R, GROUND } from '../locked/helpers.js';

test('walking one tick moves 10 units', () => {
  const world = makeWorld({ chars: [[500, GROUND]] });
  run(world, 1, { c1: R });
  assert.equal(ch(world, 'c1').x, 510);
});
```

## Debugging a random test

The failure names a seed and a tick, for example `seed 4: left/right mismatch for c2 at tick 231`. Copy the level from the test file into `test/extra/replay.js` and run it with `node test/extra/replay.js`:

```js
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, step } from '../../src/shared/sim.js';
import { makeLevel, randomInputs, GROUND } from '../locked/helpers.js';

const data = makeLevel({ chars: [[700, GROUND]] });       // use the failing test's level
const world = createWorld(parseLevel(data));              // use the same ids as the test
const frames = randomInputs(4, ['c1'], 500);              // seed, ids, ticks from the test
frames.slice(0, 231).forEach((frame, i) => {
  step(world, frame);
  if (i >= 225) console.log(i + 1, JSON.stringify(frame), JSON.stringify([...world.chars, ...world.boxes].map((b) => [b.id, b.x, b.y, b.vy])));
});
```

Delete the replay file when done. When you find the cause, keep a **small** test for it in `test/extra/`.

- **Mirror failures** mean some rule treats left and right differently: a sort by `x` that does not flip with direction, or `<` on one side and `<=` on the other.
- **Overlap failures** mean something moved without asking "is this blocked?", or moved more than one unit at a time.
- **"Never settles"** means two rules undo each other every tick.

## If you think a locked test is wrong

It was checked against a working private version, so first assume your code differs from the spec somewhere. If you can still show a contradiction between a test and `docs/SPEC.md`, write `BLOCKED.md` with the smallest example. Never change the test.
