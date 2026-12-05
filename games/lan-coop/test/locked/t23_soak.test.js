// LOCKED. T23: four players, lots of random play, people leaving and joining.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createGameServer } from '../../src/server/game-server.js';
import { connect, until } from './netkit.js';
import { assertSane, randomInputs, prng } from './helpers.js';

const levelPath = fileURLToPath(new URL('../../levels/playground.json', import.meta.url));

test('soak: 600 ticks with four players coming and going', { timeout: 120000 }, async () => {
  const host = await createGameServer({ levelPath, port: 0, host: '127.0.0.1', autoTick: false });
  const random = prng(2024);
  const seats = [];
  const add = async () => { const client = await connect(host.port); const hello = await client.hello(); seats.push({ client, id: hello.you }); };
  try {
    for (let i = 0; i < 4; i++) await add();
    const frames = randomInputs(9, ['c1', 'c2', 'c3', 'c4'], 600);
    for (let t = 0; t < frames.length; t++) {
      if (random() < 0.02 && seats.length > 1) {
        const [gone] = seats.splice(Math.floor(random() * seats.length), 1);
        gone.client.close();
        // Wait on the player count: the character count may already match before the close is handled.
        await until(() => host.session.players.size === seats.length, 'the leaver to be handled');
      } else if (random() < 0.05 && seats.length < 4) {
        await add();
      }
      if (random() < 0.05) seats[0].client.sendRaw('{"t":"input","left":');
      for (const seat of seats) seat.client.send({ t: 'input', ...frames[t][seat.id] });
      await Promise.all(seats.map((s) => s.client.sync()));
      for (const seat of seats) seat.client.inbox.length = 0;
      host.tick();
      const states = await Promise.all(seats.map((s) => s.client.next('state')));
      for (const other of states) assert.deepEqual(other, states[0], `players disagree at step ${t}`);
      assert.equal(states[0].players.length, seats.length);
      assertSane(host.session.world, `soak step ${t}:`);
    }
  } finally {
    for (const seat of seats) seat.client.close();
    await host.close();
  }
});
