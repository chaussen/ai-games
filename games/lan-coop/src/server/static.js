// Which files may be served. Task T20. Contract: docs/SPEC.md section 11.

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const SHARED = /^\/src\/shared\/[A-Za-z0-9_-]+\.js$/;
const CLIENT = /^\/src\/client\/[A-Za-z0-9_-]+\.js$/;
const LEVEL = /^\/levels\/[A-Za-z0-9_-]+\.json$/;

/** URL path -> absolute file path, or null if not allowed or missing. Must never throw. */
export function resolveStatic(urlPath) {
  try {
    if (typeof urlPath !== 'string') return null;
    const clean = urlPath.split('?')[0];
    let relative = null;
    if (clean === '/' || clean === '/index.html') relative = 'public/index.html';
    else if (clean === '/local.html') relative = 'public/local.html';
    else if (SHARED.test(clean) || CLIENT.test(clean) || LEVEL.test(clean)) relative = clean.slice(1);
    if (relative === null) return null;
    const file = path.join(ROOT, ...relative.split('/'));
    if (!existsSync(file) || !statSync(file).isFile()) return null;
    return file;
  } catch (error) {
    return null;
  }
}

export function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js') return 'text/javascript; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  return 'application/octet-stream';
}
