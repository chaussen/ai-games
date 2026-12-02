# Isle 23 of 23: Flourish 日日为昌   (id `flourish`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `flourish` |
| name / cn | `Flourish` / `日日为昌` |
| goal `want` | **昌** (日 ABOVE (on top of) 日 makes 昌). The goal never lies on the isle: the player forges it |
| biome / pal | `light` / `night` |
| size | width **48-50**, height **15-16** rows |
| direction | the boat is in the MIDDLE (30%-70% of the width); the pavilion is at one end. The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 日 ×2  山  云  风  金 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | shade, cliff, gate, vent, river; at least **5** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **山** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** finale: two directions
- **Modules to start from** (`levels/reference/PATTERNS.md`): N1 finale hub. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** The finale starts in the MIDDLE: the boat sits mid-isle and the player can head either way. One side has the shade and the gate, the other the vent and the cliff; the pavilion is on one end, the tools are spread to both. Everything learned, in two directions.
- **Suggested beats, in play order:** bank → river → shade → gate → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the cliff lists ["山","云"]. Spawn in the middle 30-70%; the pavilion at an end.

## What the old isle was like (so you do not repeat it)
It was 44 wide, 13 high, with a flat run of 14 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/flourish.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/flourish.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/flourish.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
