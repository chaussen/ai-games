// Draw a qr.js grid for a terminal (ANSI colours, two rows per text line) or as an SVG image.

/** `quiet` light modules on every side; outside the grid counts as light. */
function darkAt(grid, x, y) {
  return y >= 0 && x >= 0 && y < grid.length && x < grid.length && grid[y][x];
}

/** Lines of text. Colours are set explicitly, so it reads on dark and light terminals alike. */
export function qrToTerminal(grid, quiet = 2) {
  const lines = [];
  const end = grid.length + quiet;
  for (let y = -quiet; y < end; y += 2) {
    let line = '';
    for (let x = -quiet; x < end; x++) {
      const fg = darkAt(grid, x, y) ? 30 : 97;
      const bg = darkAt(grid, x, y + 1) ? 40 : 107;
      line += `\x1b[${fg};${bg}m▀`;
    }
    lines.push(`${line}\x1b[0m`);
  }
  return lines;
}

export function qrToSvg(grid, quiet = 4) {
  const size = grid.length + 2 * quiet;
  let path = '';
  grid.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">`
    + `<rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
