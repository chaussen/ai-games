# Isle 17 of 23: Stove 灶   (id `stove`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `stove` |
| name / cn | `Stove` / `灶` |
| goal `want` | **灶** (火 to the LEFT of 土 makes 灶). The goal never lies on the isle: the player forges it |
| biome / pal | `fire` / `dusk` |
| size | width **42-46**, height **12-14** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 火  土  水 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | boulder, embers, thorns; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **火** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **boulder**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** canyon
- **Modules to start from** (`levels/reference/PATTERNS.md`): L1 canyon boulder, C2 basin of embers. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A narrow canyon blocked by a boulder `R`. 火 scorches it, then 水 cracks it (thermal shock). Water alone only wets it. Fire alone only scorches. The player learns the ORDER.
- **Suggested beats, in play order:** bank → thorns → boulder → embers   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** The boulder is 3 high and fills the canyon floor to the ceiling. Put the 火 before the 水 on the path.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 11 high, with a flat run of 18 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/stove.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/stove.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/stove.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
