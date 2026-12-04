// `npm start` runs this file. Task T21. Contract: docs/SPEC.md section 12.

import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGameServer } from './game-server.js';
import { lanUrls } from './lan-urls.js';

const port = Number(process.env.PORT ?? 3000);
const levelPath = fileURLToPath(new URL('../../levels/playground.json', import.meta.url));

try {
  const host = await createGameServer({ levelPath, port, autoTick: true });
  console.log(`Listening on port ${host.port}`);
  console.log(`On this computer:  http://localhost:${host.port}/`);
  const urls = lanUrls(os.networkInterfaces(), host.port);
  if (urls.length === 0) {
    console.log('No network was found, so other computers cannot join.');
  } else {
    console.log('Other computers on the same network:');
    for (const url of urls) console.log(`  ${url}`);
  }
} catch (error) {
  console.error(`Could not start on port ${port}: the port is already in use.`);
  process.exitCode = 1;
}
