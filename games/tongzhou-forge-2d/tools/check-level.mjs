// check-level.mjs: the checker for level drafts (levels/README.md). Zero install: node tools/check-level.mjs <draft.js ...>
//   node tools/check-level.mjs levels/drafts/two-trees.js        one draft
//   node tools/check-level.mjs --all                             every draft in levels/drafts (also checks them against each other)
//   node tools/check-level.mjs --show levels/drafts/x.js         also print the map with column numbers and the ground profile
//   node tools/check-level.mjs --example                         the worked example (levels/reference/example-isle.js)
// A draft is a CommonJS file: module.exports = { id, name, cn, want, ... map: [...] } (levels/drafts/TEMPLATE.js).
// FAIL lines must be fixed. WARN lines are taste: fix them or say in the notes why you kept them. Exit code 1 on any FAIL.
// What it can check: the shape of the data, the numbers in the brief, repetition, and whether the *terrain* can be crossed.
// What it cannot check: that the stones solve the obstacles (a strong model writes routes.mjs later). Say so in your notes.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const IS = require(path.join(root, 'isles.js'));
const RU = require(path.join(root, 'rules.js'));
const CONTENT = require(path.join(root, 'content.js'));
const FONT = new Set(fs.readFileSync(path.join(root, 'vendor/MaShanZheng-subset.chars.txt'), 'utf8'));
const CARDS = JSON.parse(fs.readFileSync(path.join(root, 'levels/cards.json'), 'utf8')).cards;

const SOLID = new Set(['#', 'b', 'C', 'R', 'D', 'M', 'T', 'F', 'S']);
const ALLOWED = new Set('.#~_TFSbCRDMLWV'.split(''));
const SPAN = { '木': 3, '林': 5, '森': 7, '土': 2, '田': 3 };            // how wide a gap a bridge or mound stone fills
const BUILD = { '木': 3, '林': 5, '森': 7, '土': 2, '田': 3, '山': 5, '云': 6, '人': 1, '从': 2, '众': 3, '风': 4 };   // cliff height a glyph answers
const BEAT_KINDS = ['bank', 'gap', 'river', 'thorns', 'flames', 'shade', 'cliff', 'gate', 'bars', 'embers', 'current', 'vent', 'boulder', 'overhang', 'climb', 'drop', 'ledge'];
const CELL_KIND = { T: 'thorns', F: 'flames', S: 'shade', C: 'cliff', D: 'gate', M: 'bars', L: 'embers', W: 'current', V: 'vent', R: 'boulder' };
const KIND_OF_ANSWER_CELL = { cliff: 'C' };

const args = process.argv.slice(2);
const SHOW = args.includes('--show');
let files = args.filter(a => !a.startsWith('--'));
if (args.includes('--all')) files = fs.readdirSync(path.join(root, 'levels/drafts')).filter(f => f.endsWith('.js') && f !== 'TEMPLATE.js').map(f => path.join(root, 'levels/drafts', f));
if (args.includes('--example')) files = [path.join(root, 'levels/reference/example-isle.js')];
if (!files.length) { console.log('usage: node tools/check-level.mjs <draft.js ...> | --all | --example [--show]'); process.exit(2); }

const results = [];
let anyFail = false;

// every character the player can hold on this isle: what lies there, what can be written, and what those forge (木 木 makes 林, 林 and 木 make 森 ...)
function forgeable(L) {
  const have = new Map();
  for (const s of L.stones || []) have.set(s[0], (have.get(s[0]) || 0) + 1);
  const out = new Set([...have.keys(), ...(L.write || [])]);
  for (let pass = 0; pass < 3; pass++) for (const [, a, b, r] of CONTENT.recipes) {
    const ok = a === b ? (have.get(a) || 0) >= 2 || (L.write || []).includes(a) : (have.has(a) || out.has(a)) && (have.has(b) || out.has(b));
    if (ok) { out.add(r); have.set(r, Math.max(have.get(r) || 0, 1)); }
  }
  return out;
}
function load(f) { delete require.cache[require.resolve(path.resolve(f))]; return require(path.resolve(f)); }

// ---------------------------------------------------------------- the map
function parseMap(L) {
  const rows = L.map, h = rows.length, w = Math.max(...rows.map(r => r.length));
  const cells = [];   // cells[y][x], y up from the bottom
  for (let y = 0; y < h; y++) { const row = rows[h - 1 - y]; const out = []; for (let x = 0; x < w; x++) out.push(row[x] || '.'); cells.push(out); }
  return { w, h, cells, at: (x, y) => (x < 0 || x >= w || y < 0 || y >= h) ? (y >= h ? '.' : '#') : cells[y][x] };
}
// the height of the ground in a column: the top of the highest solid cell that has no air-gap to the floor of the map; -1 for a hole
function surfaceOf(m, x) {
  for (let y = m.h - 1; y >= 0; y--) {
    const c = m.at(x, y);
    if (c === '#' || c === 'b' || c === 'C' || c === 'R' || c === 'D' || c === 'M') return y + 1;
    if (c === 'T' || c === 'F' || c === 'S') continue;   // obstacle cells sit on the ground: skip down to the ground below
    if (c === '~' || c === '_') return -1;
  }
  return -1;
}
// the floor a player walks on at column x: the highest ground solid (never an obstacle cell, which is a wall on it)
function floorOf(m, x) {
  for (let y = m.h - 1; y >= 0; y--) {
    const c = m.at(x, y);
    if (c === '#' || c === 'b') return y + 1;
    if (c === '~' || c === '_') return -1;
  }
  return -1;
}

// ---------------------------------------------------------------- terrain walk (every obstacle assumed answered)
// Nodes are standing cells (x, y): ground under (x, y-1), two cells of air at y and y+1 (the player is 1.2 tall).
// This asks only: could a player get from spawn to the pavilion over this *terrain*, if every thorn, flame, shade, gate, bars, boulder, ember,
// current and vent were answered, gaps filled with the stone the isle gives, and every declared cliff climbed? Moves are generous (leaps in).
function walk(L, m, opt) {
  const solid = (x, y) => SOLID.has(m.at(x, y)) && !(opt.open && 'TFSDMR'.includes(m.at(x, y)));
  const cellSolid = (x, y) => { const c = m.at(x, y); if (c === '_') return opt.fillGaps; if ('TFSDMR'.includes(c)) return false; return c === '#' || c === 'b' || c === 'C'; };
  void solid;
  const stand = (x, y) => x >= 0 && x < m.w && y >= 0 && y < m.h && cellSolid(x, y - 1) && !cellSolid(x, y) && !cellSolid(x, y + 1);
  const nodes = new Map();
  const key = (x, y) => x * 100 + y;
  for (let x = 0; x < m.w; x++) for (let y = 1; y < m.h; y++) if (stand(x, y) && !(opt.blocked && opt.blocked(x, y))) nodes.set(key(x, y), { x, y });
  const edges = new Map();
  const add = (a, b, cost, kind) => { const k = key(a.x, a.y); if (!edges.has(k)) edges.set(k, []); edges.get(k).push({ to: b, cost, kind }); };
  const clearBetween = (x, y, x2, y2) => {         // the arc: no solid cell in the columns between, at the heights the player passes through
    const lo = Math.min(y, y2) + 1, hi = Math.max(y, y2) + 1, dir = Math.sign(x2 - x);
    for (let cx = x + dir; cx !== x2; cx += dir) for (let cy = lo; cy <= hi + 0; cy++) if (cellSolid(cx, cy)) return false;
    // above the start for a climb, above the target for a drop
    if (y2 > y) for (let cy = y + 2; cy <= y2 + 1; cy++) if (cellSolid(x, cy)) return false;
    if (y2 < y) for (let cy = y2 + 2; cy <= y + 1; cy++) if (cellSolid(x2, cy)) return false;
    return true;
  };
  for (const a of nodes.values()) {
    for (const dir of [-1, 1]) {
      for (let dx = 1; dx <= 5; dx++) {
        const x2 = a.x + dir * dx;
        for (let y2 = Math.max(1, a.y - 12); y2 <= Math.min(m.h - 2, a.y + 3); y2++) {
          if (!nodes.has(key(x2, y2))) continue;
          const dy = y2 - a.y;
          let kind = null;
          if (dx === 1 && dy <= 1 && dy >= -1) kind = dy === 0 ? 'walk' : dy > 0 ? 'step' : 'drop';
          else if (dy <= 1 && dx <= 3 && dy >= -3) kind = 'jump';
          else if (dy <= 1 && dx <= 5 && dy >= -4) kind = dx <= 3 ? 'jump' : 'leap';
          else if (dy <= 3 && dx <= 3) kind = 'leap';
          else if (dy < 0 && dx <= 5) kind = 'jump';
          if (!kind) continue;
          if (kind !== 'walk' && !clearBetween(a.x, a.y, x2, y2)) continue;
          if (dx === 1 && dy > 0 && dy <= 1) { for (let cy = a.y + 1; cy <= y2 + 1; cy++) if (cellSolid(a.x, cy)) { kind = null; break; } if (!kind) continue; }
          if (dx === 1 && dy < 0) { for (let cy = y2 + 1; cy <= a.y + 1; cy++) if (cellSolid(x2, cy)) { kind = null; break; } if (!kind) continue; }
          if (opt.noLeap && kind === 'leap') continue;
          add(a, nodes.get(key(x2, y2)), kind === 'walk' ? 1 : kind === 'step' || kind === 'drop' ? 1.5 : kind === 'jump' ? 3 : 6, kind);
        }
      }
    }
  }
  // a declared cliff is climbed by its answer: a build edge from the foot (either side) to the top
  for (const cl of cliffs(m)) {
    if (!cl.answered) continue;
    const tops = [], feet = [];
    for (let x = cl.x0; x <= cl.x1; x++) if (nodes.has(key(x, cl.y1 + 1))) tops.push(nodes.get(key(x, cl.y1 + 1)));
    for (const x of [cl.x0 - 1, cl.x1 + 1]) for (let y = 1; y <= cl.y1; y++) if (nodes.has(key(x, y))) feet.push(nodes.get(key(x, y)));
    for (const f of feet) for (const t of tops) { add(f, t, 8, 'build'); add(t, f, 1.5, 'drop'); }
  }
  // dijkstra from the spawn
  const spawn = [...nodes.values()].filter(n => Math.abs(n.x + 0.5 - L.spawn) <= 0.9).sort((p, q) => q.y - p.y)[0];
  const goal = [...nodes.values()].filter(n => Math.abs(n.x + 0.5 - L.pavilion) <= 1.4);
  if (!spawn) return { err: 'no standing place at the spawn x' };
  const dist = new Map([[key(spawn.x, spawn.y), { d: 0, prev: null, kind: null }]]);
  const todo = [spawn];
  while (todo.length) {
    todo.sort((p, q) => dist.get(key(p.x, p.y)).d - dist.get(key(q.x, q.y)).d);
    const cur = todo.shift(), cd = dist.get(key(cur.x, cur.y)).d;
    for (const e of edges.get(key(cur.x, cur.y)) || []) {
      const k = key(e.to.x, e.to.y), nd = cd + e.cost;
      if (!dist.has(k) || dist.get(k).d > nd) { dist.set(k, { d: nd, prev: cur, kind: e.kind }); todo.push(e.to); }
    }
  }
  const reached = goal.filter(n => dist.has(key(n.x, n.y))).sort((p, q) => dist.get(key(p.x, p.y)).d - dist.get(key(q.x, q.y)).d)[0];
  const out = { nodes, dist, key, spawn, reachedGoal: !!reached };
  if (reached) {
    const path = []; let c = reached, leaps = 0, builds = 0, jumps = 0, maxLeapAt = null;
    while (c) { const d = dist.get(key(c.x, c.y)); path.push({ x: c.x, y: c.y, kind: d.kind }); if (d.kind === 'leap') { leaps++; maxLeapAt = c.x; } if (d.kind === 'build') builds++; if (d.kind === 'jump') jumps++; c = d.prev; }
    out.leaps = leaps; out.builds = builds; out.jumps = jumps; out.leapAt = maxLeapAt; out.path = path.reverse();
  }
  // everything the player can reach (to find where it stalls)
  out.reachX = Math.max(...[...dist.keys()].map(k => Math.floor(k / 100)));
  out.reachXmin = Math.min(...[...dist.keys()].map(k => Math.floor(k / 100)));
  return out;
}

// sheer cliffs: connected blocks of C cells
function cliffs(m, L) {
  const seen = new Set(), out = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.at(x, y) !== 'C' || seen.has(x * 100 + y)) continue;
    const q = [[x, y]]; seen.add(x * 100 + y);
    let x0 = x, x1 = x, y0 = y, y1 = y;
    while (q.length) { const [cx, cy] = q.pop(); x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (m.at(nx, ny) === 'C' && !seen.has(nx * 100 + ny)) { seen.add(nx * 100 + ny); q.push([nx, ny]); } } }
    // height measured from the standing floor beside it
    const floor = Math.max(0, Math.min(...[x0 - 1, x1 + 1].map(cx => floorOf(m, cx)).filter(v => v >= 0), 99));
    const base = floor === 99 ? y0 : floor;
    out.push({ x0, x1, y0, y1, h: y1 + 1 - base, base, answered: false });
  }
  if (L) for (const c of out) c.answered = !!(L.answers && L.answers[String(c.x0)]);
  return out;
}

// ---------------------------------------------------------------- obstacle events left to right in play order
function events(m, L) {
  const dir = L.pavilion > L.spawn ? 1 : -1;
  const cols = []; for (let x = 0; x < m.w; x++) cols.push(x); if (dir < 0) cols.reverse();
  const out = [];
  const hist = [];
  const push = (kind, x) => { if (!out.length || out[out.length - 1].kind !== kind || Math.abs(out[out.length - 1].x - x) > 2) out.push({ kind, x }); };
  for (const x of cols) {
    const kinds = new Set();
    for (let y = 0; y < m.h; y++) { const c = m.at(x, y); if (CELL_KIND[c]) kinds.add(CELL_KIND[c]); }
    const fl = floorOf(m, x);
    if (fl < 0) { let under = false; for (let y = 0; y < m.h; y++) if (m.at(x, y) === '_') under = true; kinds.add(under ? 'gap' : 'river'); }
    else {
      // a rise or fall of 2 or more within 3 columns is a climb or a drop
      const back = hist.slice(-3);
      if (back.length && fl - Math.min(...back) >= 2) kinds.add('climb');
      if (back.length && Math.max(...back) - fl >= 2) kinds.add('drop');
      for (let y = fl + 2; y < Math.min(m.h, fl + 5); y++) if (m.at(x, y) === '#') { kinds.add('overhang'); break; }   // a ceiling over the floor
      hist.push(fl);
    }
    for (const k of kinds) push(k, x);
  }
  return out;
}

// ---------------------------------------------------------------- one draft
function check(f) {
  const msgs = [];
  const fail = s => msgs.push(['FAIL', s]), warn = s => msgs.push(['WARN', s]), note = s => msgs.push(['info', s]);
  let L;
  try { L = load(f); } catch (e) { fail('the file does not load: ' + e.message); return { f, msgs, L: null }; }
  const isExample = path.basename(f).startsWith('example');
  const card = CARDS.find(c => c.id === L.id);
  if (!card && !isExample) fail(`id "${L.id}" is not on the ramp (levels/cards.json). Use the id on your card.`);
  // ---- shape of the data
  for (const k of ['id', 'name', 'cn', 'want', 'pal', 'tip', 'map', 'spawn', 'pavilion', 'stones', 'gems', 'beats', 'biome'])
    if (L[k] === undefined) fail(`missing field "${k}"`);
  if (typeof L.regrow !== 'boolean') fail('"regrow" must be true or false');
  if (L.clouds && L.clouds.length) fail('"clouds" must be [] or absent (loose clouds are retired)');
  if (!Array.isArray(L.map) || !L.map.length || L.map.some(r => typeof r !== 'string')) { fail('"map" must be an array of strings'); return { f, msgs, L }; }
  if (card) {
    for (const k of ['want', 'cn', 'name']) if (L[k] !== card[k]) fail(`"${k}" must be "${card[k]}" (the goal and the name are fixed), you have "${L[k]}"`);
    if (L.biome !== card.biome) fail(`"biome" must be "${card.biome}"`);
  }
  if (!RU.GLYPHS[L.want] && !isExample) fail('"want" is not a character of the game');
  const m = parseMap(L);
  const widths = new Set(L.map.map(r => r.length));
  if (widths.size > 1) fail(`the rows are not all the same length (${[...widths].join(', ')}): pad with "." or "#"`);
  for (let i = 0; i < L.map.length; i++) for (const c of L.map[i]) if (!ALLOWED.has(c)) { fail(`row ${i + 1} has the character "${c}", not in the legend (. # ~ _ T F S b C R D M L W V)`); break; }
  const wMin = card ? card.width[0] : 36, wMax = card ? card.width[1] : 50, hMin = card ? card.height[0] : 10, hMax = card ? card.height[1] : 16;
  if (m.w < wMin || m.w > wMax) fail(`width ${m.w}: the card wants ${wMin}-${wMax}`);
  if (m.h < hMin || m.h > hMax) fail(`height ${m.h}: the card wants ${hMin}-${hMax}`);
  if (msgs.some(x => x[0] === 'FAIL' && /rows are not all|legend/.test(x[1]))) return { f, msgs, L };
  // ---- the boat deck, the spawn and the pavilion
  const deck = []; for (let x = 0; x < m.w; x++) for (let y = 0; y < m.h; y++) if (m.at(x, y) === 'b') deck.push([x, y]);
  if (deck.length < 4) fail('the boat deck needs at least 4 "b" cells in a row ("bbbb")');
  else {
    const ys = new Set(deck.map(d => d[1]));
    if (ys.size > 1) fail('the boat deck "b" cells must all be in one row');
    const xs = deck.map(d => d[0]); const run = Math.max(...xs) - Math.min(...xs) + 1;
    if (run !== deck.length) fail('the boat deck "b" cells must be in one unbroken row');
    if (L.spawn < Math.min(...xs) || L.spawn > Math.max(...xs) + 1) fail(`spawn ${L.spawn} is not over the deck (deck covers x ${Math.min(...xs)} to ${Math.max(...xs) + 1})`);
    if (m.at(Math.floor(L.spawn), deck[0][1] + 1) !== '.' || m.at(Math.floor(L.spawn), deck[0][1] + 2) !== '.') fail('the air above the spawn is not clear (2 cells)');
  }
  const pf = floorOf(m, Math.floor(L.pavilion));
  if (pf < 0) fail(`the pavilion at x ${L.pavilion} stands over a hole`);
  else for (let y = pf; y < pf + 3; y++) if (m.at(Math.floor(L.pavilion), y) !== '.') { fail(`the pavilion at x ${L.pavilion} has no air above it (3 cells needed): move it or clear the cells`); break; }
  if (card) {
    const side = card.spawn;
    if (side === 'R' && !(L.spawn > m.w / 2 && L.pavilion < L.spawn)) fail('the card says spawn on the RIGHT, pavilion to the left');
    if (side === 'L' && !(L.spawn < m.w / 2 && L.pavilion > L.spawn)) fail('the card says spawn on the LEFT, pavilion to the right');
    if (side === 'M' && !(L.spawn > m.w * 0.3 && L.spawn < m.w * 0.7)) fail('the card says spawn in the MIDDLE (between 30% and 70% of the width)');
    if (Math.abs(L.pavilion - L.spawn) < m.w * 0.4) fail('the pavilion is too close to the spawn (at least 40% of the width apart)');
  }
  // ---- entities
  const known = new Set(Object.keys(RU.GLYPHS));
  for (const s of L.stones || []) {
    if (!known.has(s[0])) fail(`stone "${s[0]}" is not a character of the game`);
    if (!(s[1] >= 0 && s[1] <= m.w)) fail(`stone ${s[0]} at x ${s[1]} is off the map`);
    else { const fl = floorOf(m, Math.floor(s[1])); if (fl < 0) fail(`stone ${s[0]} at x ${s[1]} lies over a hole`); }
  }
  if ((L.stones || []).some(s => s[0] === L.want)) fail('the goal character must not lie on the isle (the player forges it)');
  for (const g of [...(L.gems || []), ...(L.glow || [])]) {
    if (!(g[0] >= 0 && g[0] < m.w && g[1] >= 0 && g[1] < m.h)) fail(`gem ${JSON.stringify(g)} is off the map`);
    else if (SOLID.has(m.at(Math.floor(g[0]), Math.floor(g[1])))) fail(`gem ${JSON.stringify(g)} is inside solid rock`);
  }
  if ((L.gems || []).length < 3) warn('fewer than 3 gems: gems are the "come this way" breadcrumbs and refill 轻功; use 3-6');
  if (card) {
    const have = new Set([...(L.stones || []).map(s => s[0]), ...(L.write || [])]);
    for (const t of card.tools) if (!have.has(t)) fail(`the card's tool/piece "${t}" is neither lying on the isle (stones) nor in "write"`);
    if (card.stonesExact) { const a = (L.stones || []).map(s => s[0]).sort().join(''), b = [...card.stonesExact].sort().join(''); if (a !== b) fail(`the stones lying on this isle must be exactly ${card.stonesExact.join(' ')} (you have ${(L.stones || []).map(s => s[0]).join(' ') || 'none'})`); }
    if (card.needGlow && !(L.glow && L.glow.length)) fail('this isle needs at least one dusk glow-gem in "glow"');
    if (card.writeIsle && !(L.write && L.write.length)) fail('this is a writing isle: give "write" (see the card)');
    if (card.writeIsle) for (const t of card.writeOnly || []) { if ((L.stones || []).some(s => s[0] === t)) fail(`writing isle: "${t}" must NOT lie anywhere, it can only be written`); }
    if (!L.tip || L.tip.length < 20) fail('"tip" is empty or too short');
    for (const g of card.introduces) if (/^[^\x00-\x7f]$/u.test(g) && !(L.tip || '').includes(g)) fail(`the tip must name the new character ${g} (first appearance rule)`);
    if (/[一-鿿]/u.test(L.tip || '')) {
      const ok = FONT;
      for (const ch of (L.tip || '').match(/[一-鿿]/gu)) if (!ok.has(ch)) { fail(`the tip uses "${ch}", which is not in the game's font: write the tip with the characters of the game only`); break; }
    }
  }
  // ---- terrain
  const prof = []; for (let x = 0; x < m.w; x++) prof.push(surfaceOf(m, x));
  const flo = []; for (let x = 0; x < m.w; x++) flo.push(floorOf(m, x));
  let run = 1, longest = 1, at = 0;
  for (let x = 1; x < m.w; x++) { if (flo[x] >= 0 && flo[x] === flo[x - 1]) { run++; if (run > longest) { longest = run; at = x - run + 1; } } else run = 1; }
  if (longest > 8) fail(`${longest} columns of flat ground in a row from x ${at}: add a step, rise, drop or obstacle (max 8)`);
  else if (longest > 6) warn(`${longest} flat columns in a row from x ${at}: long, but allowed`);
  const real = flo.filter(v => v >= 0);
  const distinct = new Set(real).size;
  const mean = real.reduce((a, b) => a + b, 0) / (real.length || 1);
  const sd = Math.sqrt(real.reduce((a, b) => a + (b - mean) ** 2, 0) / (real.length || 1));
  if (distinct < 4) fail(`only ${distinct} different ground heights: the ground is too flat (4 or more)`);
  if (sd < 1.3) warn(`the ground height varies little (spread ${sd.toFixed(2)}, wanted 1.3 or more)`);
  // ---- walls must be tall enough to need their answer: a plain jump clears 1, a jump and a leap clears 3
  for (const ch of 'TFSDMR') {
    const seen = new Set();
    for (let x = 0; x < m.w; x++) for (let y = 0; y < m.h; y++) {
      if (m.at(x, y) !== ch || seen.has(x * 100 + y) || m.at(x, y - 1) === ch) continue;
      let hgt = 0; while (m.at(x, y + hgt) === ch) { seen.add(x * 100 + y + hgt); hgt++; }
      if (hgt < 3) { warn(`the ${CELL_KIND[ch]} "${ch}" at x ${x} is only ${hgt} high: a jump and a leap clears it. Make it 3 high so it has to be answered`); }
    }
  }
  // ---- cliffs
  const cl = cliffs(m, L);
  for (const c of cl) {
    if (c.h >= 3) {
      const key = String(c.x0), ans = L.answers && L.answers[key];
      if (!ans || !ans.length) fail(`the cliff at x ${c.x0}-${c.x1} (${c.h} high) has no entry in "answers" (key it by its left column: "${key}")`);
      else {
        const lies = forgeable(L);
        const good = ans.filter(g => (BUILD[g] || 0) + 2 >= c.h && lies.has(g));   // a build, then a jump and a leap from its top
        if (!good.length) fail(`the cliff at x ${c.x0} is ${c.h} high: none of ${ans.join(' ')} is both tall enough (build height + 2 for the jump and leap from its top: ${ans.map(g => g + ' ' + ((BUILD[g] || 0) + 2)).join(', ')}) and on the isle (stones or write)`);
        for (const g of ans) if (!(g in BUILD)) fail(`answer "${g}" builds nothing (use 木 林 森 土 田 山 云 人 从 众 风)`);
      }
      if (c.h > 8) fail(`the cliff at x ${c.x0} is ${c.h} high: 8 is the most any build reaches`);
    } else if (c.h > 0) warn(`a "C" cliff at x ${c.x0} only ${c.h} high: use rock "#" for anything under 3`);
  }
  const risers = [];
  for (let x = 1; x < m.w; x++) if (flo[x] >= 0 && flo[x - 1] >= 0 && flo[x] - flo[x - 1] > 3 && m.at(x, flo[x - 1]) !== 'C') risers.push([x, flo[x] - flo[x - 1]]);
  for (const [x, d] of risers) fail(`a rock wall ${d} high at x ${x} is not a plain "#" climb (max 3). Make it a "C" cliff with an answer, or lower it`);
  for (let x = 1; x < m.w; x++) if (flo[x] >= 0 && flo[x - 1] >= 0 && flo[x - 1] - flo[x] > 3 && false) void 0;
  // ---- gaps and rivers: the stone that fills them
  const lies = forgeable(L);
  const runs = [];
  for (let y = 0; y < m.h; y++) { let x = 0; while (x < m.w) { if (m.at(x, y) === '_') { let e = x; while (m.at(e + 1, y) === '_') e++; runs.push([x, e - x + 1]); x = e + 1; } else x++; } }
  for (const [x, wd] of runs) {
    if (wd > 7) fail(`the gap "_" at x ${x} is ${wd} wide: no stone spans more than 7`);
    else if (![...lies].some(g => (SPAN[g] || 0) >= wd)) fail(`the gap "_" at x ${x} is ${wd} wide but no stone on the isle spans it (木 3, 林 5, 森 7, 土 2, 田 3): add one or narrow the gap`);
  }
  // ---- the terrain walk
  const wk = walk(L, m, { fillGaps: true });
  if (wk.err) fail(wk.err);
  else if (!wk.reachedGoal) {
    fail(`the TERRAIN cannot be crossed even with every obstacle answered: the walk from the spawn stalls at x ${wk.reachXmin}-${wk.reachX} (pavilion at ${L.pavilion}). Look for a hole wider than 4, a wall higher than 3 that is not a declared "C" cliff, a 1-cell-high crawl space, or an island with no way on`);
  } else {
    const nl = walk(L, m, { fillGaps: true, noLeap: true });
    note(`terrain walk: reachable; the easiest route needs ${wk.leaps} leap(s), ${wk.jumps} jump(s), ${wk.builds} cliff build(s)${nl.reachedGoal ? '' : ' (not possible without leaps)'}`);
    // a second route at a different height: block the first route's middle third (and everything within 2 cells above or below it) and walk again
    const xs = wk.path.map(n => n.x), lo = Math.min(...xs), hi = Math.max(...xs), a = lo + (hi - lo) * 0.35, b = lo + (hi - lo) * 0.65;
    // the lane: for every column of the middle half, the band of heights the first route passes through (jumps between nodes included)
    const lane = new Map();
    for (let i = 0; i < wk.path.length; i++) {
      const p0 = wk.path[i], p1 = wk.path[Math.min(i + 1, wk.path.length - 1)];
      for (let x = Math.min(p0.x, p1.x); x <= Math.max(p0.x, p1.x); x++) { if (x < a || x > b) continue; const e = lane.get(x) || [99, -99]; lane.set(x, [Math.min(e[0], p0.y, p1.y), Math.max(e[1], p0.y, p1.y)]); }
    }
    const alt = walk(L, m, { fillGaps: true, blocked: (x, y) => lane.has(x) && y >= lane.get(x)[0] - 2 && y <= lane.get(x)[1] + 2 });
    note(alt.reachedGoal ? 'a second route exists at a different height over the middle third of the isle' : 'only one route over the middle third of the isle (no second level)');
    if (card && card.twoLevels && !alt.reachedGoal) fail('the card wants TWO LEVELS: a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy). Add one');
    if (wk.leaps > 5) warn(`the easiest route needs ${wk.leaps} leaps (around x ${wk.leapAt}): make a ledge or a step for the player`);
    if (card && card.maxLeaps !== undefined && wk.leaps > card.maxLeaps) fail(`this early isle needs ${wk.leaps} leaps; the card allows ${card.maxLeaps}. Soften the terrain`);
  }
  // ---- obstacles, repetition, beats
  const ev = events(m, L);
  const seq = ev.map(e => e.kind);
  const kinds = new Set(seq);
  note('obstacles in play order: ' + (seq.join(' > ') || '(none)'));
  if (card) {
    for (const k of card.mustKinds) if (!kinds.has(k)) fail(`the card requires "${k}" in the map and it is not there`);
    if (kinds.size < card.minKinds) fail(`only ${kinds.size} kinds of obstacle (${[...kinds].join(', ')}); the card wants at least ${card.minKinds}`);
    for (const k of card.forbidKinds || []) if (kinds.has(k)) fail(`the card forbids "${k}" on this isle`);
    // first appearance: the new mechanic sits on a calm stretch
    for (const k of card.mustKinds.filter(k => k !== 'gap' && k !== 'climb' && k !== 'drop' && k !== 'river')) {
      const i = ev.findIndex(e => e.kind === k);
      if (i > 0) { const before = ev.slice(0, i).filter(e => Math.abs(e.x - ev[i].x) < 6 && e.kind !== k && !['climb', 'drop', 'overhang'].includes(e.kind)); if (before.length && (card.introducesCells || []).includes(k)) warn(`the new "${k}" at x ${ev[i].x} has another obstacle (${before[0].kind}) within 6 cells before it: a new mechanic should debut on a calm stretch`); }
    }
  }
  for (let i = 2; i < seq.length; i++) if (seq[i] === seq[i - 1] && seq[i] === seq[i - 2]) { fail(`three "${seq[i]}" obstacles in a row near x ${ev[i].x}: vary it`); break; }
  const beats = L.beats || [];
  if (beats.length < 3 || beats.length > 5) fail(`"beats" needs 3-5 entries, you have ${beats.length}`);
  for (const b of beats) if (!BEAT_KINDS.includes(b)) fail(`beat "${b}" is not in the list: ${BEAT_KINDS.join(' ')}`);
  for (let i = 1; i < beats.length; i++) if (beats[i] === beats[i - 1]) fail(`beats repeat back to back ("${beats[i]}")`);
  for (const b of beats) if (!['bank', 'ledge'].includes(b) && !kinds.has(b)) warn(`beat "${b}" is listed but the map shows no "${b}" (check the name, or the shape of the terrain)`);
  if (card && card.beats) { const want = card.beats.join(' > '); note('the card suggests the order: ' + want); }
  // ---- how it differs from the others (the "repetitive" guard)
  const norm = (mm, LL) => { const p = []; for (let x = 0; x < mm.w; x++) p.push(Math.max(floorOf(mm, x), 0)); if (LL.pavilion > LL.spawn) p.reverse(); const out = []; for (let i = 0; i < 40; i++) out.push(p[Math.min(p.length - 1, Math.floor(i * p.length / 40))]); return out; };
  const mine = norm(m, L);
  const dist = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  const others = [];
  for (const O of IS.ISLES) { if (O.id === L.id) { others.push({ id: O.id + ' (the old one)', p: norm(parseMap(O), O), old: true }); continue; } others.push({ id: O.id + ' (current)', p: norm(parseMap(O), O) }); }
  for (const g of args.includes('--all') ? files : []) { if (path.resolve(g) === path.resolve(f)) continue; try { const O = load(g); if (O.id !== L.id && Array.isArray(O.map)) others.push({ id: O.id + ' (draft)', p: norm(parseMap(O), O), draft: true }); } catch (e) { /* its own report says so */ } }
  for (const o of others) {
    const d = dist(mine, o.p);
    if (o.old && d < 1.5) fail(`the ground profile is nearly the old isle's (average difference ${d.toFixed(2)} cells, need 1.5+): lay it out afresh`);
    else if (!o.old && o.draft && d < 1.2) fail(`the ground profile is too like ${o.id} (average difference ${d.toFixed(2)}, need 1.2+)`);
    else if (!o.old && !o.draft && d < 0.6) warn(`the ground profile is close to ${o.id} (average difference ${d.toFixed(2)})`);
  }
  let sameRows = 0;
  for (const O of IS.ISLES) { if (O.id !== L.id) { const set = new Set(O.map); sameRows = Math.max(sameRows, L.map.filter(r => set.has(r) && /[^.]/.test(r)).length / L.map.length); } }
  if (sameRows > 0.6) fail(`${Math.round(sameRows * 100)}% of the rows are copied from another isle`);
  // ---- remaining style
  const own = card ? card.signature : '';
  void own;
  if (card && !L.signature) warn('add a field "signature": one sentence naming the memorable moment (the card gives the idea)');
  return { f, msgs, L, m, prof, flo, wk, seq };
}

for (const f of files) results.push(check(f));
for (const r of results) {
  const fails = r.msgs.filter(x => x[0] === 'FAIL').length, warns = r.msgs.filter(x => x[0] === 'WARN').length;
  console.log(`\n== ${path.relative(process.cwd(), r.f)}  ${r.L ? r.L.id : ''}  ${fails ? 'FAIL' : 'PASS'} (${fails} fail, ${warns} warn)`);
  if (SHOW && r.m) {
    const header = []; for (let x = 0; x < r.m.w; x++) header.push(x % 10);
    console.log('     ' + header.join(''));
    r.L.map.forEach((row, i) => console.log(String(r.m.h - 1 - i).padStart(3) + '  ' + row));
    console.log('ground: ' + r.flo.map(v => v < 0 ? '_' : v.toString(36)).join(''));
  }
  for (const [lv, s] of r.msgs) console.log(`  ${lv === 'info' ? 'info' : lv}: ${s}`);
  if (fails) anyFail = true;
}
console.log(`\n${results.filter(r => !r.msgs.some(x => x[0] === 'FAIL')).length} of ${results.length} draft(s) pass.`);
process.exit(anyFail ? 1 : 0);
