# Isle 15 of 23: Water the Tree 书水为沐   (id `water-the-tree`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `water-the-tree` |
| name / cn | `Water the Tree` / `书水为沐` |
| goal `want` | **沐** (水 to the LEFT of 木 makes 沐). The goal never lies on the isle: the player forges it |
| biome / pal | `water` / `night` |
| size | width **38-42**, height **11-13** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木 (lying on the isle, or in `write`); you may add nothing else unless the card says so | 
- **Writing isle.** `write: ["水"]`. The character 水 must NOT lie anywhere on the isle; it can only be written.
| must contain (kinds of obstacle) | flames, gap, climb; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
Nothing new to name; the tip says in one plain English sentence what to try.

## The look of the isle (this is where the variety comes from)
- **Texture:** dry grove
- **Modules to start from** (`levels/reference/PATTERNS.md`): D2 flame wall, A1 stepped bank. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A dry grove: a flame wall between you and the thirsty tree, and no 水 anywhere on the isle. The player must WRITE 水 and pour it (泼). Make the flames the centrepiece: tall, near the pavilion, lit warm.
- **Suggested beats, in play order:** bank → gap → flames → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** "write": ["水"] and stones: exactly one 木. The tip must say there is no water here and WRITE makes it.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 20 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/water-the-tree.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/water-the-tree.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/water-the-tree.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
