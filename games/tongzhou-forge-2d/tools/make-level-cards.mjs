// make-level-cards.mjs: writes levels/cards.json and levels/cards/NN-<id>.md from the design matrix below and the current isles.
// The matrix is the part that stops the isles being alike: every isle gets a different spawn side, size, texture, signature moment and beat order,
// chosen here once so a delegated author cannot drift back to "flat ground, one gap, one wall". Edit the matrix, rerun, commit.
//   node tools/make-level-cards.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS = require(path.join(root, 'isles.js'));
const C = require(path.join(root, 'content.js'));
const RU = require(path.join(root, 'rules.js'));

// kinds: gap river thorns flames shade cliff gate bars embers current vent boulder overhang climb drop
// spawn: R = boat on the right, pavilion to the left; L = boat on the left, pavilion to the right; M = boat in the middle (two ways to go)
const M = [
  { id: 'two-trees', spawn: 'R', width: [40, 44], height: [10, 12], tools: ['木', '木'], introduces: ['木'], mustKinds: ['gap', 'climb'], minKinds: 2, maxLeaps: 1,
    beats: ['bank', 'gap', 'climb'], texture: 'rolling bank', module: ['A1 stepped bank', 'B1 one-gap river'],
    signature: 'You can see the pavilion over the river from the boat. The first 木 you throw into the 3-wide gap grows a bridge in plain view; a gentle stepped bank on each side. This is the tutorial: calm, readable, pretty.',
    notes: 'The only obstacle that matters is one `_` gap of 3 (木 spans 3). Make the banks rolling (steps of 1) so it is not flat. No thorns, no cliffs.' },
  { id: 'one-tree', spawn: 'L', width: [36, 40], height: [11, 13], tools: ['木'], introduces: [], mustKinds: ['gap', 'climb'], minKinds: 2, maxLeaps: 1, stonesExact: ['木'], writeIsle: true,
    beats: ['bank', 'climb', 'gap', 'drop'], texture: 'island hop', module: ['A2 rock stair up', 'B2 islet'],
    signature: 'Only ONE 木 lies on the isle, on a rock shelf you reach by plain jumps. The player has to notice the 书 WRITE button and write the second 木. A small islet in the middle of the river makes a nice place to stand and write.',
    notes: '"write": ["木"] and stones: exactly one 木. The tip must say the pavilion needs two trees and that WRITE makes the second (English is fine; the character 木 is in the tip).' },
  { id: 'sun-and-moon', twoLevels: true, spawn: 'R', width: [44, 48], height: [12, 14], tools: ['火', '木', '日', '月'], introduces: ['火'], mustKinds: ['thorns', 'gap'], minKinds: 4, maxLeaps: 2, introducesCells: ['thorns'],
    beats: ['bank', 'gap', 'drop', 'thorns', 'climb'], texture: 'hollow valley', module: ['C1 valley', 'D1 thorn bush', 'T1 hill with a tunnel (two levels)'],
    signature: 'A lantern-lit hollow: the path drops into a valley whose floor is full of thorns, and climbs the far side. The 火 stone lies on the rim, so the player SEES the thorns from above before reaching them. Thorns are a verb lesson: 火 is delivered (thrown or set within reach, or the GRAB verb 点), not carried past.',
    notes: 'Thorn hedge `T` cells are 2-3 high across the valley floor path. 日 and 月 (the goal pieces) lie on opposite sides of the valley.' },
  { id: 'dawn', spawn: 'R', width: [42, 46], height: [13, 15], tools: ['木', '日'], introduces: ['木'], mustKinds: ['cliff', 'gap'], minKinds: 3, maxLeaps: 2, needGlow: true, introducesCells: ['cliff'],
    beats: ['bank', 'gap', 'cliff', 'ledge'], texture: 'stepped cliff terraces', module: ['E1 cliff h3', 'B1 one-gap river'],
    signature: 'The first sheer cliff in the game, 3 high, with a 木 lying at its foot (a harmless first example: throw or set the 木 at the foot and a trunk grows up the face). 日 lies on the ledge above. A dusk-only glow-gem sits somewhere you only see at dusk.',
    notes: 'answers: the cliff keyed by its left column lists ["木"]. Ledge on top is wide enough to stand on (3+ cells).' },
  { id: 'old-leaf', spawn: 'L', width: [40, 44], height: [12, 14], tools: ['口', '十', '土'], introduces: ['土'], mustKinds: ['cliff', 'climb'], minKinds: 3, maxLeaps: 2,
    beats: ['bank', 'climb', 'gap', 'cliff'], texture: 'terraces', module: ['F1 terraces', 'E2 cliff h4'],
    signature: 'A terraced hillside: three stairs of terraces, the last riser a 4-high sheer cliff. 口 and 十 lie on the terrace below, tempting the player to stack them (they slide off: inert stones cannot carry height). 土 lies on the first terrace; set it at the foot and an earth ramp rises.',
    notes: 'answers: the 4-high cliff lists ["土"] (土 2 + jump and leap reaches 4). Add one gap or a thorn patch on a lower terrace so there are 3 kinds.' },
  { id: 'friends', spawn: 'R', width: [42, 46], height: [14, 16], tools: ['月', '月', '云'], introduces: ['云'], mustKinds: ['cliff', 'river', 'shade'], minKinds: 3, maxLeaps: 2, introducesCells: ['cliff'],
    beats: ['bank', 'river', 'shade', 'cliff'], texture: 'cave and pillar', module: ['G1 pillar', 'H1 cave with curtain'],
    signature: 'A tall rock pillar, 6 high, with a ledge on top. A 云 lies at its foot: set it down, stand on it, and it carries you up. A shade curtain hangs in a short cave before the pillar (the goal pieces 月 are light: they shine it away).',
    notes: 'answers: the pillar (a `C` block 6 high) lists ["云"]. The water is a `~` hole of 3 or less with NO `_` over it (no stone here spans a gap); the player leaps it.' },
  { id: 'rest', twoLevels: true, spawn: 'L', width: [44, 48], height: [11, 13], tools: ['人', '木', '水'], introduces: ['水'], mustKinds: ['flames', 'climb'], minKinds: 3, maxLeaps: 2,
    beats: ['bank', 'gap', 'flames', 'climb'], texture: 'river with an islet', module: ['B2 islet', 'D2 flame wall', 'T1 hill with a tunnel (two levels)'],
    signature: 'A wide river with an islet in the middle and a wall of flames guarding the far bank. 水 lies on the islet (pour it on the flames: 泼). Reeds, a low sun.',
    notes: 'Flames `F` are 3 high and 1-2 wide in a corridor. Keep the 水 on the near side of the flames.' },
  { id: 'early-light', spawn: 'R', width: [40, 44], height: [14, 16], tools: ['日', '十'], introduces: ['日'], mustKinds: ['shade', 'overhang', 'climb'], minKinds: 3, maxLeaps: 2,
    beats: ['bank', 'overhang', 'shade', 'climb'], texture: 'cave', module: ['H1 cave with curtain', 'A2 rock stair up'],
    signature: 'You walk INTO a cave: a rock ceiling over the middle third, a curtain of shade across it, and a 3-high rock step inside. 日 shines the shade away (照). Outside, a bright ridge you can see through the cave mouth.',
    notes: 'The cave ceiling is `#` cells 3 above the floor (the player is 1.2 tall, jumps 1.65: ceiling at 3 leaves a jump). The 3-high step inside is plain rock `#` (a jump and a leap), not a `C` cliff: nothing lying here would answer a cliff.' },
  { id: 'fruit-field', twoLevels: true, spawn: 'L', width: [44, 48], height: [10, 12], tools: ['田', '木', '火'], introduces: ['田'], mustKinds: ['gap', 'thorns'], minKinds: 3, maxLeaps: 2,
    beats: ['bank', 'thorns', 'gap', 'climb'], texture: 'low terraced fields', module: ['F1 terraces', 'B3 wide gap', 'T1 hill with a tunnel (two levels)'],
    signature: 'Low rolling fields in three terraces, with a 3-wide gap between two of them: 田 thrown into it comes up as a mound (a field); 木 grows a bridge instead. A thorn hedge marks a field edge.',
    notes: 'Keep it low (10-12 high) and WIDE: this is the first isle that feels like a landscape rather than a tower.' },
  { id: 'red-earth', spawn: 'R', width: [42, 46], height: [12, 14], tools: ['土', '火', '水'], introduces: ['水'], mustKinds: ['embers', 'thorns', 'cliff'], minKinds: 4, maxLeaps: 2, introducesCells: ['embers'],
    beats: ['bank', 'thorns', 'embers', 'cliff'], texture: 'basin', module: ['C2 basin of embers', 'E2 cliff h4'],
    signature: 'A basin of glowing embers `L` (not solid, they hurt). The first stretch is short (3 cells) so the lesson is cheap: 水 makes a steam crossing for 3 seconds; 土 covers it for good. A 4-high cliff after.',
    notes: 'answers: the 4-high cliff lists ["土"]. Embers are a floor hazard: put them in the floor row between two shoulders of rock.' },
  { id: 'good', spawn: 'L', width: [42, 46], height: [13, 15], tools: ['女', '子', '日'], introduces: ['日'], mustKinds: ['shade', 'river', 'climb'], minKinds: 3, maxLeaps: 3,
    beats: ['bank', 'climb', 'river', 'shade'], texture: 'stepped shelves', module: ['A2 rock stair up', 'B5 pit with curtain'],
    signature: 'A shade curtain stands in a narrow channel behind a 3-wide pit of water. The player has two ways: THROW 日 from the near edge so it lands within reach of the curtain (a throw delivers), or leap the pit and set it down beside the shade. A pair of shelves on the way up teach the throw.',
    notes: 'The pit is `~` only (no `_`: nothing here spans a gap) and at most 3 wide so a leap crosses it. The curtain `S` is 3 high, 2-3 cells beyond the pit edge. Keep 女 and 子 well away from the shade.' },
  { id: 'apricot', spawn: 'R', width: [40, 44], height: [11, 13], tools: ['木', '口', '金', '火'], introduces: ['金'], mustKinds: ['gate', 'gap', 'thorns'], minKinds: 3, maxLeaps: 2, introducesCells: ['gate'],
    beats: ['bank', 'gate', 'gap', 'thorns'], texture: 'wooden fence line', module: ['I1 gate', 'B1 one-gap river'],
    signature: 'A wooden gate `D` beside a wooden bridge. 金 lies right next to the gate (a calm first example). The trap: fire also burns the gate, but it burns your bridge too, so the player must pick: chop the gate with 金 (砍) or burn it and lose the bridge.',
    notes: 'Gate `D` is 3 high across a path. Put the 木 bridge spot within 2 cells of the gate so the cost is real.' },
  { id: 'partner', twoLevels: true, spawn: 'L', width: [44, 48], height: [12, 14], tools: ['人', '火', '木', '金'], introduces: ['火'], mustKinds: ['thorns', 'gate', 'gap'], minKinds: 3, maxLeaps: 3,
    beats: ['bank', 'thorns', 'gap', 'gate', 'climb'], texture: 'long corridor with shoulders', module: ['D1 thorn bush', 'I1 gate', 'B3 wide gap', 'T1 hill with a tunnel (two levels)'],
    signature: 'Order matters: the thorns sit right beside the place you would bridge. Burn the thorns BEFORE you grow the bridge or the fire takes the bridge too. A long corridor with rocky shoulders, a gate at the end of the bridge.',
    notes: 'Make the thorns 2 cells from the gap edge so the counter (fire burns wood within reach) is a real decision.' },
  { id: 'bathe', twoLevels: true, spawn: 'R', width: [44, 48], height: [12, 14], tools: ['水', '木', '石', '土'], introduces: ['石'], mustKinds: ['current', 'flames', 'gap'], minKinds: 3, maxLeaps: 3, introducesCells: ['current'],
    beats: ['bank', 'current', 'gap', 'flames'], texture: 'waterfall', module: ['J1 current', 'D2 flame wall', 'T1 hill with a tunnel (two levels)'],
    signature: 'A waterfall: a current `W` sweeping loose stones downstream (to the left, unless you set "flow"). A 石 stone holds against the stream; a 土 dam stops it. The first current is 1 cell wide and harmless.',
    notes: 'Current `W` cells are a vertical column in the air with a floor under them. Do not put gems in the current.' },
  { id: 'water-the-tree', spawn: 'L', width: [38, 42], height: [11, 13], tools: ['木'], introduces: [], mustKinds: ['flames', 'gap', 'climb'], minKinds: 3, maxLeaps: 2, stonesExact: ['木'], writeIsle: true, writeOnly: ['水'],
    beats: ['bank', 'gap', 'flames', 'climb'], texture: 'dry grove', module: ['D2 flame wall', 'A1 stepped bank'],
    signature: 'A dry grove: a flame wall between you and the thirsty tree, and no 水 anywhere on the isle. The player must WRITE 水 and pour it (泼). Make the flames the centrepiece: tall, near the pavilion, lit warm.',
    notes: '"write": ["水"] and stones: exactly one 木. The tip must say there is no water here and WRITE makes it.' },
  { id: 'leaf', spawn: 'R', width: [42, 46], height: [14, 16], tools: ['口', '十', '风', '云'], introduces: ['风'], mustKinds: ['vent', 'shade', 'cliff'], minKinds: 3, maxLeaps: 2, introducesCells: ['vent'],
    beats: ['bank', 'shade', 'vent', 'cliff'], texture: 'vertical shaft', module: ['K1 vent shaft', 'H1 cave with curtain'],
    signature: 'A vertical shaft: a vent `V` in the floor under a 5-high cliff. Set a 风 stone beside the vent and an updraft lifts you to the ledge; 云 lasts longer. The cave before it has shade.',
    notes: 'answers: the 5-high cliff lists ["云"]. The vent sits at the foot of that cliff.' },
  { id: 'stove', spawn: 'L', width: [42, 46], height: [12, 14], tools: ['火', '土', '水'], introduces: ['火'], mustKinds: ['boulder', 'embers', 'thorns'], minKinds: 3, maxLeaps: 2, introducesCells: ['boulder'],
    beats: ['bank', 'thorns', 'boulder', 'embers'], texture: 'canyon', module: ['L1 canyon boulder', 'C2 basin of embers'],
    signature: 'A narrow canyon blocked by a boulder `R`. 火 scorches it, then 水 cracks it (thermal shock). Water alone only wets it. Fire alone only scorches. The player learns the ORDER.',
    notes: 'The boulder is 3 high and fills the canyon floor to the ceiling. Put the 火 before the 水 on the path.' },
  { id: 'blaze', spawn: 'R', width: [44, 48], height: [11, 13], tools: ['火', '火', '土'], introduces: ['炎'], mustKinds: ['bars', 'thorns', 'flames', 'climb'], minKinds: 4, maxLeaps: 3, introducesCells: ['bars'],
    beats: ['bank', 'flames', 'bars', 'climb'], texture: 'ironworks across a river', module: ['M1 iron bars', 'D2 flame wall'],
    signature: 'Iron bars `M` across the way: 火 melts them (点). A thorn hedge on an islet is too far across water for a single 火: the two-fire 炎 has reach 2.6. Reach is the lesson.',
    notes: 'The thorns sit across 3 cells of water from the throwing spot, so 火 (1.3) cannot reach but 炎 (2.6) can; or the player throws.' },
  { id: 'forest', spawn: 'L', width: [48, 50], height: [15, 16], tools: ['木', '木', '木', '金'], introduces: ['森'], mustKinds: ['cliff', 'gap', 'gate'], minKinds: 3, maxLeaps: 3,
    beats: ['bank', 'gap', 'gate', 'cliff'], texture: 'giant cliff and canopy', module: ['E3 cliff h7', 'B4 five gap'],
    signature: 'A cliff as tall as a tree: 7 high. 森 (three trees) grows a 7-high trunk; 林 a 5-high one (and a jump finishes it). A 5-wide gap earlier needs 林. The tallest isle so far; the camera follows the climb.',
    notes: 'answers: the 7-high cliff lists ["森","林"]. A 5-wide `_` gap needs 林 (span 5): 木 木 makes 林.' },
  { id: 'crowd', spawn: 'R', width: [42, 46], height: [13, 15], tools: ['人', '人', '人'], introduces: ['众'], mustKinds: ['cliff', 'thorns', 'gap'], minKinds: 3, maxLeaps: 3,
    beats: ['bank', 'gap', 'thorns', 'cliff'], texture: 'ruined stair', module: ['F2 ruined stair', 'E2 cliff h4'],
    signature: 'A stair of people: three 人 stack into 从 then 众 (bearing folk can stand on each other, up to 3). A 4-high cliff is climbed by a stack of 3 plus a jump. A ruin of broken steps.',
    notes: 'answers: the cliff lists ["众","从"]. No fire here: thorns must be crossable with a leap or by a ledge route above them.' },
  { id: 'burn', spawn: 'L', width: [44, 48], height: [13, 15], tools: ['火', '木', '木', '水'], introduces: ['焚'], mustKinds: ['thorns', 'gap', 'cliff'], minKinds: 4, maxLeaps: 3,
    beats: ['bank', 'thorns', 'gap', 'cliff', 'drop'], texture: 'bridge over a pit', module: ['D1 thorn bush', 'B3 wide gap', 'E2 cliff h4'],
    signature: 'Burn it, then rebuild it: the thorns choke a rope-bridge gap. Burn them with 火 (it also burns any 木 near), then grow the bridge with the second 木, then climb. Counters under pressure.',
    notes: 'answers: the cliff lists ["木"].' },
  { id: 'drench', spawn: 'R', width: [46, 50], height: [14, 16], tools: ['水', '木', '木', '云', '土'], introduces: ['雨'], mustKinds: ['flames', 'current', 'cliff', 'climb'], minKinds: 4, maxLeaps: 3,
    beats: ['bank', 'current', 'flames', 'climb', 'cliff'], texture: 'wet cliffs and a mound', module: ['J1 current', 'D2 flame wall', 'E2 cliff h4'],
    signature: '云 on 水 makes 雨 (rain) with a long reach (2.6): flames across a current that you cannot stand next to are put out from afar. Wet cliffs, a mound in the stream.',
    notes: 'answers: the cliff lists ["云","土"].' },
  { id: 'flourish', spawn: 'M', width: [48, 50], height: [15, 16], tools: ['日', '日', '山', '云', '风', '金'], introduces: ['山'], mustKinds: ['shade', 'cliff', 'gate', 'vent', 'river'], minKinds: 5, maxLeaps: 3,
    beats: ['bank', 'river', 'shade', 'gate', 'cliff'], texture: 'finale: two directions', module: ['N1 finale hub'],
    signature: 'The finale starts in the MIDDLE: the boat sits mid-isle and the player can head either way. One side has the shade and the gate, the other the vent and the cliff; the pavilion is on one end, the tools are spread to both. Everything learned, in two directions.',
    notes: 'answers: the cliff lists ["山","云"]. Spawn in the middle 30-70%; the pavilion at an end.' },
];

const recipeOf = ch => { const r = C.recipes.find(x => x[3] === ch); return r ? r : null; };
const recipeText = ch => { const r = recipeOf(ch); if (!r) return 'no recipe'; return r[0] === '⿰' ? `${r[1]} to the LEFT of ${r[2]} makes ${ch}` : `${r[1]} ABOVE (on top of) ${r[2]} makes ${ch}`; };
const profile = L => { const rows = L.map, h = rows.length, w = rows[0].length; let flat = 1, best = 1, prev = -2; for (let x = 0; x < w; x++) { let f = -1; for (let y = h - 1; y >= 0; y--) { const c = rows[h - 1 - y][x]; if (c === '#' || c === 'b') { f = y + 1; break; } if (c === '~' || c === '_') break; } if (f >= 0 && f === prev) { flat++; best = Math.max(best, flat); } else flat = 1; prev = f; } return { w, h, flat: best }; };

const cards = IS.ISLES.map((L, i) => {
  const m = M.find(x => x.id === L.id);
  if (!m) throw new Error('no matrix row for ' + L.id);
  const p = profile(L);
  return { n: i + 1, id: L.id, name: L.name, cn: L.cn, want: L.want, pal: L.pal, biome: ({ 'two-trees': 'wood', 'one-tree': 'wood', 'sun-and-moon': 'light', dawn: 'wood', 'old-leaf': 'earth', friends: 'light', rest: 'water', 'early-light': 'light', 'fruit-field': 'earth', 'red-earth': 'fire', good: 'light', apricot: 'wood', partner: 'wood', bathe: 'water', 'water-the-tree': 'water', leaf: 'light', stove: 'fire', blaze: 'fire', forest: 'wood', crowd: 'earth', burn: 'fire', drench: 'water', flourish: 'light' })[L.id],
    recipe: recipeText(L.want), old: { ...p, stones: L.stones.map(s => s[0]).join(' ') }, ...m, forbidKinds: m.forbidKinds || [] };
});
fs.writeFileSync(path.join(root, 'levels/cards.json'), JSON.stringify({ _notice: 'Generated by tools/make-level-cards.mjs from its matrix and isles.js. Edit the matrix there, not this file.', cards }, null, 1));

fs.mkdirSync(path.join(root, 'levels/cards'), { recursive: true });
const dirName = { R: 'the boat is on the RIGHT, the pavilion to the LEFT (the player walks left)', L: 'the boat is on the LEFT, the pavilion to the RIGHT (the player walks right)', M: 'the boat is in the MIDDLE (30%-70% of the width); the pavilion is at one end' };
for (const c of cards) {
  const num = String(c.n).padStart(2, '0');
  const write = c.writeIsle ? `\n- **Writing isle.** \`write: ${JSON.stringify(c.writeOnly || c.tools)}\`. ${c.writeOnly ? 'The character ' + c.writeOnly.join(' ') + ' must NOT lie anywhere on the isle; it can only be written.' : 'Exactly the stones below lie on it; the second piece is written.'}` : '';
  const md = `# Isle ${c.n} of 23: ${c.name} ${c.cn}   (id \`${c.id}\`)

> Read \`levels/README.md\` and \`levels/reference/CHEATSHEET.md\` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | \`${c.id}\` |
| name / cn | \`${c.name}\` / \`${c.cn}\` |
| goal \`want\` | **${c.want}** (${c.recipe}). The goal never lies on the isle: the player forges it |
| biome / pal | \`${c.biome}\` / \`${c.pal}\` |
| size | width **${c.width[0]}-${c.width[1]}**, height **${c.height[0]}-${c.height[1]}** rows |
| direction | ${dirName[c.spawn]}. The boat deck (\`bbbb\`, 4+ cells, one row) is at the spawn end; \`spawn\` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | ${[...new Set(c.tools)].map(t => t + (c.tools.filter(x => x === t).length > 1 ? ' ×' + c.tools.filter(x => x === t).length : '')).join('  ')} (lying on the isle${c.writeIsle ? ', or in \`write\`' : ''}); you may add nothing else unless the card says so | ${write}
| must contain (kinds of obstacle) | ${c.mustKinds.join(', ')}; at least **${c.minKinds}** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most ${c.maxLeaps} leap(s) |${c.twoLevels ? '\n| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |' : ''}${c.needGlow ? '\n| glow gems | at least one dusk glow-gem in `glow` |' : ''}${c.forbidKinds.length ? '\n| forbidden | ' + c.forbidKinds.join(', ') + ' |' : ''}

## What is new for the player here
${c.introduces.length ? 'The tip must name ' + c.introduces.map(g => '**' + g + '**').join(' and ') + ' (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). ' : 'Nothing new to name; the tip says in one plain English sentence what to try.'}${(c.introducesCells || []).length ? ' It debuts the obstacle **' + c.introducesCells.join(', ') + '**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.' : ''}

## The look of the isle (this is where the variety comes from)
- **Texture:** ${c.texture}
- **Modules to start from** (\`levels/reference/PATTERNS.md\`): ${c.module.join(', ')}. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** ${c.signature}
- **Suggested beats, in play order:** ${c.beats.join(' → ')}   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** ${c.notes}

## What the old isle was like (so you do not repeat it)
It was ${c.old.w} wide, ${c.old.h} high, with a flat run of ${c.old.flat} cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. \`levels/drafts/${c.id}.js\`: copy \`levels/drafts/TEMPLATE.js\` and fill it in. Run \`node tools/check-level.mjs --show levels/drafts/${c.id}.js\` until it prints PASS with no WARN you cannot justify.
2. \`levels/drafts/${c.id}.notes.md\`: copy \`levels/drafts/NOTES-TEMPLATE.md\` and fill in every heading.
`;
  fs.writeFileSync(path.join(root, 'levels/cards', `${num}-${c.id}.md`), md);
}
// one ready-to-paste author prompt per card
fs.mkdirSync(path.join(root, 'levels/prompts/author'), { recursive: true });
const tpl = fs.readFileSync(path.join(root, 'levels/prompts/AUTHOR.md'), 'utf8').split('\n---\n')[1];
for (const c of cards) {
  const num = String(c.n).padStart(2, '0');
  fs.writeFileSync(path.join(root, 'levels/prompts/author', `${num}-${c.id}.txt`), tpl.replaceAll('NN-ID', `${num}-${c.id}`).replaceAll('ID', c.id).trim() + '\n');
}
console.log('wrote levels/cards.json, ' + cards.length + ' cards and ' + cards.length + ' author prompts');
