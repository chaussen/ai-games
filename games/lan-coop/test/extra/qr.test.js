// The join QR code (not a task card; John asked for it). Known values from the QR standard and its
// worked examples, plus a separate reader (qr-decode.js) that must read every code back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeQr, rsDivisor, rsRemainder, formatBits, versionBits } from '../../src/server/qr.js';
import { qrToSvg, qrToTerminal } from '../../src/server/qr-draw.js';
import { decodeQr } from './qr-decode.js';

test('Reed–Solomon check codewords match the "HELLO WORLD" 1-M worked example', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(rsRemainder(data, rsDivisor(10)), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('format and version bits match the standard tables', () => {
  assert.equal(formatBits(0).toString(2).padStart(15, '0'), '101010000010010', 'level M, mask 0');
  assert.equal(formatBits(5).toString(2).padStart(15, '0'), '100000011001110', 'level M, mask 5');
  assert.equal(formatBits(7).toString(2).padStart(15, '0'), '100101010100000', 'level M, mask 7');
  assert.equal(versionBits(7).toString(2).padStart(18, '0'), '000111110010010100');
  assert.equal(versionBits(10).toString(2).padStart(18, '0'), '001010010011010011');
});

test('every version 1-10 reads back, with all Reed–Solomon checks zero', () => {
  const seen = new Set();
  for (let length = 1; length <= 213; length += 3) {
    const text = Array.from({ length }, (_, i) => String.fromCharCode(33 + ((i * 7 + length) % 90))).join('');
    const grid = encodeQr(text);
    const read = decodeQr(grid);
    assert.equal(read.level, 0, 'level M');
    assert.equal(read.mode, 4, 'byte mode');
    assert.ok(read.ok, `check codewords for length ${length}`);
    assert.ok(read.formatCopiesAgree, 'both format copies and the dark module');
    assert.equal(read.text, text);
    seen.add(read.version);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('join addresses read back; finder patterns sit in three corners', () => {
  for (const url of ['http://192.168.1.23:3000/', 'http://10.0.0.7:65535/', 'http://172.16.254.254:8080/']) {
    const grid = encodeQr(url);
    assert.equal(decodeQr(grid).text, url);
    const n = grid.length;
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      assert.equal(grid[y][x] && grid[y + 6][x + 6] && !grid[y + 1][x + 1] && grid[y + 3][x + 3], true);
    }
  }
  assert.throws(() => encodeQr('x'.repeat(214)), /too long/);
});

test('drawings: SVG has one dark square per dark module; terminal uses two rows per line', () => {
  const grid = encodeQr('http://192.168.1.23:3000/');
  const dark = grid.flat().filter(Boolean).length;
  assert.equal((qrToSvg(grid).match(/h1v1h-1z/g) || []).length, dark);
  assert.equal(qrToTerminal(grid, 2).length, Math.ceil((grid.length + 4) / 2));
});
