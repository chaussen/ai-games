// levels-test.mjs: tests for the delegation kit (levels/): cards, modules, and the checker itself (tools/check-level.mjs). No port, no browser.
//   node levels-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const root = path.dirname(fileURLToPath(import.meta.url));
const IS = require('./isles.js'), RU = require('./rules.js');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } };
const run = (...a) => spawnSync('node', [path.join(root, ...a[0].split('/')), ...a.slice(1)], { cwd: root, encoding: 'utf8' });
const FONT = new Set(fs.readFileSync(path.join(root, 'vendor/MaShanZheng-subset.chars.txt'), 'utf8'));

// ---- cards
const cards = JSON.parse(fs.readFileSync(path.join(root, 'levels/cards.json'), 'utf8')).cards;
ok(cards.length === IS.ISLES.length && cards.every((c, i) => c.id === IS.ISLES[i].id), 'a card for every isle, in the ramp order');
const KINDS = new Set(['gap', 'river', 'thorns', 'flames', 'shade', 'cliff', 'gate', 'bars', 'embers', 'current', 'vent', 'boulder', 'overhang', 'climb', 'drop']);
for (const c of cards) {
  const num = String(c.n).padStart(2, '0');
  ok(fs.existsSync(path.join(root, 'levels/cards', `${num}-${c.id}.md`)), c.id + ': card file');
  ok(fs.existsSync(path.join(root, 'levels/prompts/author', `${num}-${c.id}.txt`)), c.id + ': author prompt');
  ok(c.width[0] >= 36 && c.width[1] <= 50 && c.height[0] >= 10 && c.height[1] <= 16 && c.width[0] <= c.width[1] && c.height[0] <= c.height[1], c.id + ': size ranges inside 36-50 x 10-16');
  ok(c.tools.every(t => RU.GLYPHS[t]), c.id + ': every tool is a character of the game');
  ok(c.introduces.every(g => FONT.has(g)), c.id + ': introduced characters are in the font');
  ok(c.mustKinds.every(k => KINDS.has(k)) && c.minKinds >= c.mustKinds.filter(k => k !== 'climb' && k !== 'drop').length - 1, c.id + ': mustKinds are known kinds');
  ok(['R', 'L', 'M'].includes(c.spawn), c.id + ': spawn side');
  ok(c.beats.length >= 3 && c.beats.length <= 5 && c.beats.every((b, i) => i === 0 || b !== c.beats[i - 1]), c.id + ': beats 3-5, no repeats');
  const have = new Set([...c.tools, ...(c.writeOnly || [])]);
  for (let pass = 0; pass < 3; pass++) for (const [, a, b, res] of require('./content.js').recipes) if (have.has(a) && have.has(b)) have.add(res);   // what the tools forge
  const goalPieces = (require('./content.js').recipes.find(r => r[3] === c.want) || []).slice(1, 3);
  ok(goalPieces.every(g => have.has(g)), c.id + ': the goal pieces can be made from the tools (or written on a writing isle)');
}
ok(new Set(cards.map(c => c.texture)).size >= 18, 'at least 18 different textures across 23 cards (variety is designed in)');
ok(cards.filter(c => c.spawn === 'R').length >= 8 && cards.filter(c => c.spawn === 'L').length >= 8, 'spawn sides are mixed');
ok(new Set(cards.map(c => c.width.join('-') + 'x' + c.height.join('-'))).size >= 12, 'size ranges are varied');

// ---- modules: equal widths, ground to ground, and every module assembles alone behind the boat start
const mtxt = fs.readFileSync(path.join(root, 'levels/reference/modules.txt'), 'utf8');
const mods = []; let cur = null;
for (const line of mtxt.split('\n')) { if (line.startsWith('//')) continue; if (line.startsWith('@')) { cur = { id: line.slice(1).split(' | ')[0].trim(), rows: [] }; mods.push(cur); } else if (line.trim() && cur) cur.rows.push(line.trim()); }
ok(mods.length >= 20, mods.length + ' modules');
for (const m of mods) {
  ok(new Set(m.rows.map(r => r.length)).size === 1, m.id + ': rows are the same length');
  ok(/^[.#~_TFSbCRDMLWV]+$/.test(m.rows.join('')), m.id + ': only legend characters');
}
for (const m of mods) {
  if (m.id === 'S1' || m.id === 'N1') continue;
  const r = run('tools/assemble-modules.mjs', 'S1', m.id, 'P1');
  ok(r.status === 0 && /map: \[/.test(r.stdout), `S1 ${m.id} P1 assembles (${(r.stderr || '').trim().slice(0, 80)})`);
  const rm = run('tools/assemble-modules.mjs', 'S1', m.id + '~', 'P1', '--mirror');
  ok(rm.status === 0, `S1 ${m.id}~ P1 --mirror assembles`);
}

// ---- the checker
const ex = run('tools/check-level.mjs', '--example');
ok(ex.status === 0 && /PASS/.test(ex.stdout), 'the worked example passes the checker\n' + ex.stdout);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'levels-'));
const base = require(path.join(root, 'levels/reference/example-isle.js'));
const draft = (name, patch) => { const f = path.join(tmp, 'example-' + name + '.js'); fs.writeFileSync(f, 'module.exports=' + JSON.stringify({ ...base, ...patch })); return run('tools/check-level.mjs', f); };
const flatRows = ['.'.repeat(44), '.'.repeat(44), '.'.repeat(44), '.'.repeat(44), '.'.repeat(44), 'bbbb' + '#'.repeat(40), '~~~~' + '#'.repeat(40), '~~~~' + '#'.repeat(40)];
let r = draft('flat', { map: flatRows, spawn: 1.5, pavilion: 40.5, stones: [], gems: [[8, 6], [18, 6], [28, 6]], beats: ['bank', 'gap', 'climb'] });
ok(r.status === 1 && /flat/.test(r.stdout), 'a flat isle fails');
r = draft('wall', { map: base.map.map((row, i) => i === base.map.length - 8 ? row : row), stones: base.stones });
ok(r.status === 0, 'unchanged copy passes (control)');
const wallMap = base.map.map(row => row.slice()); // a 6-high rock wall at x 9..10 across the valley approach
for (let i = 2; i < 6; i++) wallMap[i] = wallMap[i].slice(0, 15) + '##' + wallMap[i].slice(17);
r = draft('wall2', { map: wallMap });
ok(r.status === 1 && /rock wall/.test(r.stdout), 'a rock wall higher than 3 fails');
const sealed = base.map.map((row, i) => i >= 5 ? row.slice(0, 24) + '~'.repeat(10) + row.slice(34) : row);
r = draft('hole', { map: sealed });
ok(r.status === 1 && /cannot be crossed|stalls/.test(r.stdout), 'an 8-wide water hole fails the terrain walk');
r = draft('gap', { stones: [['火', 5.5]] });
ok(r.status === 1 && /spans it/.test(r.stdout), 'a gap with no stone wide enough fails');
r = draft('goal', { stones: [...base.stones, ['林', 12.5]] });
ok(r.status === 1 && /goal character must not lie/.test(r.stdout), 'the goal lying on the isle fails');
r = draft('clouds', { clouds: [[1, 2]] });
ok(r.status === 1 && /clouds/.test(r.stdout), 'clouds fail');
r = draft('rows', { map: base.map.map((row, i) => i === 3 ? row + '.' : row) });
ok(r.status === 1 && /same length/.test(r.stdout), 'uneven rows fail');
r = draft('cliff', { map: base.map.map((row, i) => i >= 4 && i <= 7 ? row.slice(0, 21) + 'C' + row.slice(22) : row) });
ok(r.status === 1 && /answers|rock wall/.test(r.stdout), 'a tall cliff with no answer fails');
const tpl = run('tools/check-level.mjs', 'levels/drafts/TEMPLATE.js');
ok(tpl.status === 1, 'the untouched template fails (id is not on the ramp): nobody can hand it in by accident');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `LEVELS: ${n - bad} passed, ${bad} FAILED` : `ALL ${n} LEVELS CHECKS PASSED`);
process.exit(bad ? 1 : 0);
