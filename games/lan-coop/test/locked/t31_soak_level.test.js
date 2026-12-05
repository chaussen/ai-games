// LOCKED. T31: four players on the testbed: falls, returns, the key, joins and leaves, all over real sockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createGameServer } from '../../src/server/game-server.js';
import { allCharIds } from '../../src/shared/sim.js';
import { connect, until } from './netkit.js';
import { assertSane, randomInputs, prng } from './helpers.js';

const levelPath = fileURLToPath(new URL('../../levels/testbed.json', import.meta.url));

test('soak: 900 ticks on the testbed with four players coming and going', { timeout: 180000 }, async () => {
  const host = await createGameServer({ levelPath, port: 0, host: '127.0.0.1', autoTick: false });
  const random = prng(31);
  const seats = [];
  const add = async () => { const client = await connect(host.port); const hello = await client.hello(); seats.push({ client, id: hello.you }); };
  const seen = { fell: 0, carried: 0 };
  try {
    for (let i = 0; i < 4; i++) await add();
    const frames = randomInputs(77, ['c1', 'c2', 'c3', 'c4'], 900);
    for (let t = 0; t < frames.length; t++) {
      if (random() < 0.01 && seats.length > 1) {
        const [gone] = seats.splice(Math.floor(random() * seats.length), 1);
        gone.client.close();
        await until(() => host.session.players.size === seats.length, 'the leaver to be handled');
        assert.equal(allCharIds(host.session.world).length, Math.max(2, seats.length), 'out characters count too');
      } else if (random() < 0.03 && seats.length < 4) {
        await add();
      }
      if (random() < 0.01) seats[0].client.send({ t: 'reset' });
      for (const seat of seats) seat.client.send({ t: 'input', ...frames[t][seat.id] });
      await Promise.all(seats.map((s) => s.client.sync()));
      for (const seat of seats) seat.client.inbox.length = 0;
      host.tick();
      const states = await Promise.all(seats.map((s) => s.client.next('state')));
      for (const other of states) assert.deepEqual(other, states[0], `players disagree at step ${t}`);
      assert.equal(states[0].players.length, seats.length);
      assertSane(host.session.world, `soak step ${t}:`);
      if (states[0].out.length) seen.fell += 1;
      if (states[0].key.carrier) seen.carried += 1;
    }
    assert.ok(seen.fell > 0, 'the random play should include falls');
  } finally {
    for (const seat of seats) seat.client.close();
    await host.close();
  }
});
