# Isle 19 of 23: Forest 三木成森   (id `forest`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `forest` |
| name / cn | `Forest` / `三木成森` |
| goal `want` | **森** (木 ABOVE (on top of) 林 makes 森). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `dusk` |
| size | width **48-50**, height **15-16** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木 ×3  金 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | cliff, gap, gate; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **森** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** giant cliff and canopy
- **Modules to start from** (`levels/reference/PATTERNS.md`): E3 cliff h7, B4 five gap. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A cliff as tall as a tree: 7 high. 森 (three trees) grows a 7-high trunk; 林 a 5-high one (and a jump finishes it). A 5-wide gap earlier needs 林. The tallest isle so far; the camera follows the climb.
- **Suggested beats, in play order:** bank → gap → gate → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the 7-high cliff lists ["森","林"]. A 5-wide `_` gap needs 林 (span 5): 木 木 makes 林.

## What the old isle was like (so you do not repeat it)
It was 46 wide, 11 high, with a flat run of 23 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/forest.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/forest.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/forest.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
