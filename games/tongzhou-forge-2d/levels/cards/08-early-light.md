# Isle 8 of 23: Early Light 早   (id `early-light`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `early-light` |
| name / cn | `Early Light` / `早` |
| goal `want` | **早** (日 ABOVE (on top of) 十 makes 早). The goal never lies on the isle: the player forges it |
| biome / pal | `light` / `night` |
| size | width **40-44**, height **14-16** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 日  十 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | shade, overhang, climb; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **日** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** cave
- **Modules to start from** (`levels/reference/PATTERNS.md`): H1 cave with curtain, A2 rock stair up. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** You walk INTO a cave: a rock ceiling over the middle third, a curtain of shade across it, and a 3-high rock step inside. 日 shines the shade away (照). Outside, a bright ridge you can see through the cave mouth.
- **Suggested beats, in play order:** bank → overhang → shade → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** The cave ceiling is `#` cells 3 above the floor (the player is 1.2 tall, jumps 1.65: ceiling at 3 leaves a jump). The 3-high step inside is plain rock `#` (a jump and a leap), not a `C` cliff: nothing lying here would answer a cliff.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 12 high, with a flat run of 14 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/early-light.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/early-light.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/early-light.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
