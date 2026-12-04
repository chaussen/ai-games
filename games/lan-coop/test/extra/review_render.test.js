// Review (gate P2): labels must be readable. The weight was drawn in the box colour (invisible), and
// "YOU" took the colour of whichever character was drawn last (c1 was labelled in c2's blue).
import test from 'node:test';
import assert from 'node:assert/strict';
import { render, CHAR_COLORS } from '../../src/client/render.js';
import { parseLevel } from '../../src/shared/level.js';
import { createWorld, snapshot } from '../../src/shared/sim.js';
import { readFileSync } from 'node:fs';

function fakeCtx() {
  const calls = [];
  const ctx = { fillStyle: '', strokeStyle: '', font: '', textAlign: '', textBaseline: '', lineWidth: 1 };
  for (const op of ['fillRect', 'strokeRect', 'fillText']) {
    ctx[op] = (...args) => calls.push({ op, args, fillStyle: ctx.fillStyle, strokeStyle: ctx.strokeStyle });
  }
  return { ctx, calls };
}

test('weight label and YOU marker use their own colours', () => {
  const level = parseLevel(JSON.parse(readFileSync(new URL('../../levels/playground.json', import.meta.url), 'utf8')));
  const world = createWorld(level, { ids: ['c1', 'c2', 'c3', 'c4'] });
  const { ctx, calls } = fakeCtx();
  render(ctx, level, snapshot(world), { you: 'c1' });
  const heavyFill = calls.find((c) => c.op === 'fillRect' && c.fillStyle !== '' && c.args[2] === 200 * 0.4);
  const weight = calls.find((c) => c.op === 'fillText' && c.args[0] === '2');
  assert.notEqual(weight.fillStyle, heavyFill.fillStyle, 'weight text must not match the box fill');
  const you = calls.find((c) => c.op === 'fillText' && c.args[0] === 'YOU');
  const outline = calls.find((c) => c.op === 'strokeRect');
  assert.ok(!CHAR_COLORS.includes(you.fillStyle), 'YOU label must not borrow a character colour');
  assert.equal(you.fillStyle, outline.strokeStyle);
});
