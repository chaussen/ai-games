// `npm start` runs this file. Task T21. Contract: docs/SPEC.md section 12.

import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGameServer } from './game-server.js';
import { lanUrls } from './lan-urls.js';

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error(`PORT must be a whole number from 0 to 65535, not "${process.env.PORT}".`);
  process.exit(1);
}
const levelPath = fileURLToPath(new URL('../../levels/playground.json', import.meta.url));

try {
  const host = await createGameServer({ levelPath, port, autoTick: true });
  const lines = [
    `Listening on port ${host.port}`,
    `On this computer:  http://localhost:${host.port}/`,
  ];
  const urls = lanUrls(os.networkInterfaces(), host.port);
  if (urls.length === 0) {
    lines.push('No network was found, so other computers cannot join.');
  } else {
    lines.push('Other computers on the same network:');
    for (const url of urls) lines.push(`  ${url}`);
  }
  console.log(lines.join('\n'));
} catch (error) {
  if (error && error.code === 'EADDRINUSE') {
    console.error(`Could not start on port ${port}: the port is already in use.`);
  } else {
    // Any other failure (a broken level file, no permission for the port...) is reported as it is.
    console.error(`Could not start the game host: ${error && error.message ? error.message : error}`);
  }
  process.exitCode = 1;
}
