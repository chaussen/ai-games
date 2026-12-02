# Isle 22 of 23: Drench 淋   (id `drench`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `drench` |
| name / cn | `Drench` / `淋` |
| goal `want` | **淋** (水 to the LEFT of 林 makes 淋). The goal never lies on the isle: the player forges it |
| biome / pal | `water` / `night` |
| size | width **46-50**, height **14-16** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 水  木 ×2  云  土 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | flames, current, cliff, climb; at least **4** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **雨** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** wet cliffs and a mound
- **Modules to start from** (`levels/reference/PATTERNS.md`): J1 current, D2 flame wall, E2 cliff h4. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** 云 on 水 makes 雨 (rain) with a long reach (2.6): flames across a current that you cannot stand next to are put out from afar. Wet cliffs, a mound in the stream.
- **Suggested beats, in play order:** bank → current → flames → climb → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the cliff lists ["云","土"].

## What the old isle was like (so you do not repeat it)
It was 44 wide, 11 high, with a flat run of 19 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/drench.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/drench.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/drench.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
