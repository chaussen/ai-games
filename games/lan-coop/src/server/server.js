// `npm start` runs this file. Task T21. Contract: docs/SPEC.md section 12.

import os from 'node:os';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGameServer } from './game-server.js';
import { joinUrls } from './join-info.js';
import { encodeQr } from './qr.js';
import { qrToTerminal } from './qr-draw.js';

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error(`PORT must be a whole number from 0 to 65535, not "${process.env.PORT}".`);
  process.exit(1);
}
// SPEC §17: LEVEL picks which level the host runs; without it, playground.
const levelName = process.env.LEVEL || 'playground';
if (!/^[A-Za-z0-9_-]+$/.test(levelName)) {
  console.error(`Level "${levelName}" is not a level name: use letters, digits, "-" or "_".`);
  process.exit(1);
}
const levelPath = fileURLToPath(new URL(`../../levels/${levelName}.json`, import.meta.url));
if (!existsSync(levelPath)) {
  console.error(`There is no level named "${levelName}" in the levels folder.`);
  process.exit(1);
}

try {
  const host = await createGameServer({ levelPath, port, autoTick: true });
  const lines = [
    `Listening on port ${host.port}`,
    `Level: ${levelName}`,
    `On this computer:  http://localhost:${host.port}/`,
  ];
  // Same addresses as lanUrls (SPEC 11), the likely Wi-Fi or cable one first.
  const urls = joinUrls(os.networkInterfaces(), host.port);
  if (urls.length === 0) {
    lines.push('No network was found, so other computers cannot join.');
  } else {
    lines.push('Other computers on the same network:');
    for (const url of urls) lines.push(`  ${url}`);
    if (process.stdout.isTTY) {
      lines.push(`Scan to join (${urls[0]}):`, ...qrToTerminal(encodeQr(urls[0])));
    }
    lines.push(`The join address and code also show on this computer's page: http://localhost:${host.port}/`);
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
