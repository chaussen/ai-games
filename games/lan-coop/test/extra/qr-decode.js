// A small QR reader for tests only: it reads a grid made by src/server/qr.js back to text.
// Written separately from the encoder: function areas, bit order, masks and the Reed–Solomon
// check are worked out again here, so an encoder mistake shows up as a failed read.

const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const BLOCKS = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]],
  [18, [31, 31, 31, 31]], [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]]];

function functionMap(size, version) {
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const mark = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) fn[y][x] = true; };
  mark(0, 0, 9, 9); mark(size - 8, 0, 8, 9); mark(0, size - 8, 9, 8); // finders, separators, format
  mark(6, 0, 1, size); mark(0, 6, size, 1);
  const at = ALIGN[version];
  const inFinder = (x, y) => (x < 9 || x > size - 9) && (y < 9 || y > size - 9) && !(x > size - 9 && y > size - 9);
  for (const ay of at) for (const ax of at) if (!inFinder(ax, ay)) mark(ax - 2, ay - 2, 5, 5);
  if (version >= 7) { mark(size - 11, 0, 3, 6); mark(0, size - 11, 6, 3); }
  return fn;
}

function readFormat(grid) {
  let bits = 0;
  const cells = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  cells.forEach(([x, y], i) => { if (grid[y][x]) bits |= 1 << i; });
  return bits ^ 0x5412;
}

function readFormatCopy(grid) {
  const n = grid.length;
  let bits = 0;
  for (let i = 0; i < 8; i++) if (grid[8][n - 1 - i]) bits |= 1 << i;
  for (let i = 8; i < 15; i++) if (grid[n - 15 + i][8]) bits |= 1 << i;
  return bits ^ 0x5412;
}

const EXP = [];
for (let i = 0, x = 1; i < 255; i++) { EXP.push(x); x = (x << 1) ^ (x & 0x80 ? 0x11d : 0); x &= 0xff; }
const LOG = []; EXP.forEach((v, i) => { LOG[v] = i; });
const gmul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

/** Every check value (the codeword polynomial at alpha^0 .. alpha^(n-1)) must be zero. */
export function syndromesZero(block, ecLength) {
  for (let i = 0; i < ecLength; i++) {
    let s = 0;
    for (const c of block) s = gmul(s, EXP[i]) ^ c;
    if (s !== 0) return false;
  }
  return true;
}

export function decodeQr(grid) {
  const size = grid.length;
  const version = (size - 17) / 4;
  const format = readFormat(grid);
  const level = format >>> 13;
  const mask = (format >>> 10) & 7;
  const masks = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (((y / 2) | 0) + ((x / 3) | 0)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const fn = functionMap(size, version);
  const bits = [];
  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col = 5;
    for (let k = 0; k < size; k++) {
      const y = up ? size - 1 - k : k;
      for (const x of [col, col - 1]) if (!fn[y][x]) bits.push(grid[y][x] !== masks[mask](x, y) ? 1 : 0);
    }
    up = !up;
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  const [ec, lengths] = BLOCKS[version];
  const blocks = lengths.map(() => []);
  let at = 0;
  for (let i = 0; i < Math.max(...lengths); i++) lengths.forEach((n, b) => { if (i < n) blocks[b].push(bytes[at++]); });
  for (let i = 0; i < ec; i++) blocks.forEach((b) => b.push(bytes[at++]));
  const ok = blocks.every((b) => syndromesZero(b, ec));
  const data = blocks.flatMap((b, i) => b.slice(0, lengths[i]));
  const stream = data.flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((s) => (b >>> s) & 1));
  const take = (from, n) => stream.slice(from, from + n).reduce((a, b) => a * 2 + b, 0);
  const mode = take(0, 4);
  const countLen = version < 10 ? 8 : 16;
  const length = take(4, countLen);
  const out = [];
  for (let i = 0; i < length; i++) out.push(take(4 + countLen + 8 * i, 8));
  const formatCopiesAgree = readFormatCopy(grid) === format && grid[size - 8][8] === true;
  return { version, level, mask, mode, ok, formatCopiesAgree, text: new TextDecoder().decode(new Uint8Array(out)) };
}
