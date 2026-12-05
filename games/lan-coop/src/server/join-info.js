// Which address other computers should use to join, and the /join.json and /join.svg routes the
// host's own page uses to show it. Not part of a task card: John asked for it.

import os from 'node:os';
import { lanUrls } from './lan-urls.js';
import { encodeQr } from './qr.js';
import { qrToSvg } from './qr-draw.js';

// Adapters other computers usually cannot reach: containers, virtual machines, VPNs.
const VIRTUAL = /docker|veth|br-|vbox|virtualbox|vmnet|vmware|vethernet|hyper-v|wsl|tun\d|tap\d|tailscale|zerotier|^zt|lxc|lxd|podman|awdl|llw/i;

function rank(name, url) {
  const ip = new URL(url).hostname;
  let r = 3;
  if (/^192\.168\./.test(ip)) r = 0;
  else if (/^10\./.test(ip)) r = 1;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) r = 2;
  else if (/^169\.254\./.test(ip)) r = 8; // no router handed out an address
  if (VIRTUAL.test(name) || /^192\.168\.56\./.test(ip)) r += 10;
  return r;
}

/** The same addresses as lanUrls, the likely Wi-Fi or cable one first. */
export function joinUrls(interfaces, port) {
  const found = [];
  for (const [name, list] of Object.entries(interfaces || {})) {
    for (const url of lanUrls({ [name]: list }, port)) found.push({ url, r: rank(name, url) });
  }
  return found.sort((a, b) => a.r - b.r).map((f) => f.url);
}

/** Answers GET /join.json and /join.svg?i=N. Returns false for every other path. */
export function handleJoinRequest(req, res, port, interfaces = os.networkInterfaces()) {
  let url;
  try {
    url = new URL(req.url, 'http://host');
  } catch (error) {
    return false;
  }
  if (url.pathname !== '/join.json' && url.pathname !== '/join.svg') return false;
  const urls = joinUrls(interfaces, port);
  if (url.pathname === '/join.json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ urls }));
    return true;
  }
  const i = Number(url.searchParams.get('i') || 0);
  if (!Number.isInteger(i) || i < 0 || i >= urls.length) {
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }
  res.setHeader('Content-Type', 'image/svg+xml');
  res.end(qrToSvg(encodeQr(urls[i])));
  return true;
}
