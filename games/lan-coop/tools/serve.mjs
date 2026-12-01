// LOCKED. Serves the one-computer test page (no game host involved).  npm run serve
import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { abs } from './lib.mjs';

const port = Number(process.env.PORT ?? 8000);
const server = http.createServer((request, response) => {
  const url = request.url.split('?')[0];
  const file = url === '/' || url === '/local.html' ? 'public/local.html'
    : /^\/(src\/shared|src\/client)\/[A-Za-z0-9_-]+\.js$|^\/levels\/[A-Za-z0-9_-]+\.json$/.test(url) ? url.slice(1) : null;
  if (!file || !existsSync(abs(file))) {
    response.writeHead(404);
    return response.end('Not found');
  }
  const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'application/json';
  response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
  return response.end(readFileSync(abs(file)));
});
server.listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}/  (Ctrl+C to stop)`));
