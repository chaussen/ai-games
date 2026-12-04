// T19 hardening: 2000 random session calls; the roster stays consistent after every one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../../src/shared/level.js';
import { makeLevel, prng, GROUND } from '../../test/locked/helpers.js';
import { createSession, join, leave, setInput, requestReset, tickSession, listPlayers } from '../../src/server/session.js';

const level = parseLevel(makeLevel({ chars: [[100, GROUND], [400, GROUND]] }));
const CLIENTS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const INPUTS = [{}, { left: true }, { right: true }, { jump: true }, { left: true, jump: true }];

test('2000 random join/leave/input/tick calls keep the roster valid', () => {
  const random = prng(4242);
  const session = createSession(level);
  for (let i = 0; i < 2000; i++) {
    const roll = random();
    if (roll < 0.3) join(session, CLIENTS[Math.floor(random() * CLIENTS.length)]);
    else if (roll < 0.45) leave(session, CLIENTS[Math.floor(random() * CLIENTS.length)]);
    else if (roll < 0.75) setInput(session, CLIENTS[Math.floor(random() * CLIENTS.length)], INPUTS[Math.floor(random() * INPUTS.length)]);
    else if (roll < 0.78) requestReset(session);
    else tickSession(session);

    const count = session.world.chars.length;
    assert.ok(count >= level.minCharacters && count <= level.maxCharacters, `call ${i}: ${count} characters`);
    const ids = session.world.chars.map((c) => c.id);
    const owned = listPlayers(session);
    for (const id of owned) assert.ok(ids.includes(id), `call ${i}: ${id} is owned but missing`);
    assert.equal(new Set(owned).size, owned.length, `call ${i}: two players share a character`);
    assert.ok(owned.length <= session.world.chars.length, `call ${i}: more owners than characters`);
  }
});
