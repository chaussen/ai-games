// Mask choice for qr.js: the four penalty rules of the QR standard. Lower is easier to scan.

function runs(line) {
  let score = 0;
  let run = 1;
  for (let i = 1; i <= line.length; i++) {
    if (i < line.length && line[i] === line[i - 1]) {
      run++;
    } else {
      if (run >= 5) score += run - 2;
      run = 1;
    }
  }
  return score;
}

// Dark-light-dark-dark-dark-light-dark next to four light modules looks like a finder pattern.
const FINDER_LIKE = ['10111010000', '00001011101'];

function finderLike(line) {
  const text = line.map((dark) => (dark ? '1' : '0')).join('');
  let score = 0;
  for (const pattern of FINDER_LIKE) {
    for (let at = text.indexOf(pattern); at !== -1; at = text.indexOf(pattern, at + 1)) score += 40;
  }
  return score;
}

export function penalty(grid) {
  const n = grid.length;
  let score = 0;
  for (let i = 0; i < n; i++) {
    const row = grid[i];
    const column = grid.map((r) => r[i]);
    score += runs(row) + runs(column) + finderLike(row) + finderLike(column);
  }
  let dark = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (grid[y][x]) dark++;
      if (y < n - 1 && x < n - 1) {
        const c = grid[y][x];
        if (grid[y][x + 1] === c && grid[y + 1][x] === c && grid[y + 1][x + 1] === c) score += 3;
      }
    }
  }
  const k = Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1;
  return score + Math.max(0, k) * 10;
}
