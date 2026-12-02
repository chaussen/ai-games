# Isle 10 of 23: Red Earth 赤   (id `red-earth`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `red-earth` |
| name / cn | `Red Earth` / `赤` |
| goal `want` | **赤** (土 ABOVE (on top of) 火 makes 赤). The goal never lies on the isle: the player forges it |
| biome / pal | `fire` / `dusk` |
| size | width **42-46**, height **12-14** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 土  火  水 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | embers, thorns, cliff; at least **4** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **水** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **embers**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** basin
- **Modules to start from** (`levels/reference/PATTERNS.md`): C2 basin of embers, E2 cliff h4. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A basin of glowing embers `L` (not solid, they hurt). The first stretch is short (3 cells) so the lesson is cheap: 水 makes a steam crossing for 3 seconds; 土 covers it for good. A 4-high cliff after.
- **Suggested beats, in play order:** bank → thorns → embers → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the 4-high cliff lists ["土"]. Embers are a floor hazard: put them in the floor row between two shoulders of rock.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 11 high, with a flat run of 15 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/red-earth.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/red-earth.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/red-earth.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
