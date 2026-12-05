// QR code encoder for the join address. Byte mode, error correction level M, versions 1–10
// (up to 213 bytes: plenty for a URL). No packages. Not part of a task card: John asked for it.

import { penalty } from './qr-penalty.js';
import { rsDivisor, rsRemainder } from './qr-rs.js';

export { rsDivisor, rsRemainder };

// Per version: [error-correction codewords per block, [[blocks, data codewords per block], ...]].
const BLOCKS = [null,
  [10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]],
  [16, [[4, 27]]], [18, [[4, 31]]], [22, [[2, 38], [2, 39]]], [22, [[3, 36], [2, 37]]], [26, [[4, 43], [1, 44]]]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const MAX_VERSION = 10;

export function dataCapacity(version) {
  return BLOCKS[version][1].reduce((sum, [n, k]) => sum + n * k, 0);
}

function countBits(version) { return version < 10 ? 8 : 16; }

function pickVersion(length) {
  for (let v = 1; v <= MAX_VERSION; v++) {
    if (Math.ceil((4 + countBits(v) + 8 * length) / 8) <= dataCapacity(v)) return v;
  }
  throw new Error(`Text of ${length} bytes is too long for a QR code here (most is 213).`);
}

export function dataCodewords(bytes, version) {
  const bits = [];
  const put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  const capacity = dataCapacity(version);
  put(0b0100, 4);
  put(bytes.length, countBits(version));
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity * 8 - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((acc, b) => (acc << 1) | b, 0));
  for (let pad = 0xec; out.length < capacity; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/** Split into blocks, add check codewords, and interleave as the standard says. */
export function interleave(data, version) {
  const [ecLength, groups] = BLOCKS[version];
  const divisor = rsDivisor(ecLength);
  const blocks = [];
  let at = 0;
  for (const [count, size] of groups) {
    for (let i = 0; i < count; i++) {
      const d = data.slice(at, at += size);
      blocks.push({ d, e: rsRemainder(d, divisor) });
    }
  }
  const out = [];
  const longest = Math.max(...blocks.map((b) => b.d.length));
  for (let i = 0; i < longest; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
  for (let i = 0; i < ecLength; i++) for (const b of blocks) out.push(b.e[i]);
  return out;
}

function set(q, x, y, dark) {
  q.grid[y][x] = dark;
  q.fn[y][x] = true;
}

function drawSquare(q, cx, cy, radius, darkAt) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 0 && y >= 0 && x < q.size && y < q.size) set(q, x, y, darkAt(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  }
}

/** The 15 format bits for level M (indicator 00) and `mask`. */
export function formatBits(mask) {
  let rem = mask;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((mask << 10) | rem) ^ 0x5412;
}

function drawFormat(q, mask) {
  const bits = formatBits(mask);
  const bit = (i) => ((bits >>> i) & 1) === 1;
  const s = q.size;
  for (let i = 0; i <= 5; i++) set(q, 8, i, bit(i));
  set(q, 8, 7, bit(6));
  set(q, 8, 8, bit(7));
  set(q, 7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(q, 14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(q, s - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(q, 8, s - 15 + i, bit(i));
  set(q, 8, s - 8, true);
}

/** The 18 version bits (versions 7 and up). */
export function versionBits(version) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

function drawFunctionPatterns(q) {
  for (let i = 0; i < q.size; i++) {
    set(q, 6, i, i % 2 === 0);
    set(q, i, 6, i % 2 === 0);
  }
  const at = ALIGN[q.version];
  const last = at.length - 1;
  at.forEach((ay, i) => at.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    drawSquare(q, ax, ay, 2, (d) => d !== 1);
  }));
  for (const [cx, cy] of [[3, 3], [q.size - 4, 3], [3, q.size - 4]]) drawSquare(q, cx, cy, 4, (d) => d !== 2 && d !== 4);
  drawFormat(q, 0); // reserves the format area; drawn again with the real mask later
  if (q.version >= 7) {
    const bits = versionBits(q.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = q.size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(q, a, b, dark);
      set(q, b, a, dark);
    }
  }
}

/** Codeword bits go up and down two-column strips from the bottom right, skipping column 6. */
function placeData(q, codewords) {
  let i = 0;
  for (let right = q.size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vert = 0; vert < q.size; vert++) {
      const y = upward ? q.size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        if (q.fn[y][x]) continue;
        if (i < codewords.length * 8) q.grid[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
        i++;
      }
    }
  }
}

export const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Text -> square grid of booleans (true = dark), without the quiet zone. */
export function encodeQr(text) {
  const bytes = [...new TextEncoder().encode(String(text))];
  const version = pickVersion(bytes.length);
  const size = 17 + 4 * version;
  const codewords = interleave(dataCodewords(bytes, version), version);
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const blank = () => Array.from({ length: size }, () => new Array(size).fill(false));
    const q = { version, size, grid: blank(), fn: blank() };
    drawFunctionPatterns(q);
    placeData(q, codewords);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!q.fn[y][x] && MASKS[mask](x, y)) q.grid[y][x] = !q.grid[y][x];
    drawFormat(q, mask);
    const score = penalty(q.grid);
    if (best === null || score < best.score) best = { score, grid: q.grid };
  }
  return best.grid;
}
