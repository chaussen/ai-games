# Isle 11 of 23: Good 女子为好   (id `good`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `good` |
| name / cn | `Good` / `女子为好` |
| goal `want` | **好** (女 to the LEFT of 子 makes 好). The goal never lies on the isle: the player forges it |
| biome / pal | `light` / `dusk` |
| size | width **42-46**, height **13-15** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 女  子  日 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | shade, river, climb; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **日** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** stepped shelves
- **Modules to start from** (`levels/reference/PATTERNS.md`): A2 rock stair up, B5 pit with curtain. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A shade curtain stands in a narrow channel behind a 3-wide pit of water. The player has two ways: THROW 日 from the near edge so it lands within reach of the curtain (a throw delivers), or leap the pit and set it down beside the shade. A pair of shelves on the way up teach the throw.
- **Suggested beats, in play order:** bank → climb → river → shade   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** The pit is `~` only (no `_`: nothing here spans a gap) and at most 3 wide so a leap crosses it. The curtain `S` is 3 high, 2-3 cells beyond the pit edge. Keep 女 and 子 well away from the shade.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 22 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/good.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/good.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/good.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
