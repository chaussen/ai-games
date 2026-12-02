# Isle 18 of 23: Blaze 火火为炎   (id `blaze`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `blaze` |
| name / cn | `Blaze` / `火火为炎` |
| goal `want` | **炎** (火 ABOVE (on top of) 火 makes 炎). The goal never lies on the isle: the player forges it |
| biome / pal | `fire` / `night` |
| size | width **44-48**, height **11-13** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 火 ×2  土 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | bars, thorns, flames, climb; at least **4** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **炎** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **bars**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** ironworks across a river
- **Modules to start from** (`levels/reference/PATTERNS.md`): M1 iron bars, D2 flame wall. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** Iron bars `M` across the way: 火 melts them (点). A thorn hedge on an islet is too far across water for a single 火: the two-fire 炎 has reach 2.6. Reach is the lesson.
- **Suggested beats, in play order:** bank → flames → bars → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** The thorns sit across 3 cells of water from the throwing spot, so 火 (1.3) cannot reach but 炎 (2.6) can; or the player throws.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 11 high, with a flat run of 32 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/blaze.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/blaze.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/blaze.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
