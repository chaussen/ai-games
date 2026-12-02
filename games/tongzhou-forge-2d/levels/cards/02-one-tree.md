# Isle 2 of 23: One Tree 书木成林   (id `one-tree`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `one-tree` |
| name / cn | `One Tree` / `书木成林` |
| goal `want` | **林** (木 to the LEFT of 木 makes 林). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `dusk` |
| size | width **36-40**, height **11-13** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木 (lying on the isle, or in `write`); you may add nothing else unless the card says so | 
- **Writing isle.** `write: ["木"]`. Exactly the stones below lie on it; the second piece is written.
| must contain (kinds of obstacle) | gap, climb; at least **2** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 1 leap(s) |

## What is new for the player here
Nothing new to name; the tip says in one plain English sentence what to try.

## The look of the isle (this is where the variety comes from)
- **Texture:** island hop
- **Modules to start from** (`levels/reference/PATTERNS.md`): A2 rock stair up, B2 islet. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** Only ONE 木 lies on the isle, on a rock shelf you reach by plain jumps. The player has to notice the 书 WRITE button and write the second 木. A small islet in the middle of the river makes a nice place to stand and write.
- **Suggested beats, in play order:** bank → climb → gap → drop   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** "write": ["木"] and stones: exactly one 木. The tip must say the pavilion needs two trees and that WRITE makes the second (English is fine; the character 木 is in the tip).

## What the old isle was like (so you do not repeat it)
It was 36 wide, 10 high, with a flat run of 24 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/one-tree.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/one-tree.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/one-tree.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
