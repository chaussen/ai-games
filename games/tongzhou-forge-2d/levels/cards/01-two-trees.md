# Isle 1 of 23: Two Trees 双木成林   (id `two-trees`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `two-trees` |
| name / cn | `Two Trees` / `双木成林` |
| goal `want` | **林** (木 to the LEFT of 木 makes 林). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `dusk` |
| size | width **40-44**, height **10-12** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木 ×2 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | gap, climb; at least **2** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 1 leap(s) |

## What is new for the player here
The tip must name **木** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** rolling bank
- **Modules to start from** (`levels/reference/PATTERNS.md`): A1 stepped bank, B1 one-gap river. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** You can see the pavilion over the river from the boat. The first 木 you throw into the 3-wide gap grows a bridge in plain view; a gentle stepped bank on each side. This is the tutorial: calm, readable, pretty.
- **Suggested beats, in play order:** bank → gap → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** The only obstacle that matters is one `_` gap of 3 (木 spans 3). Make the banks rolling (steps of 1) so it is not flat. No thorns, no cliffs.

## What the old isle was like (so you do not repeat it)
It was 36 wide, 10 high, with a flat run of 24 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/two-trees.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/two-trees.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/two-trees.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
