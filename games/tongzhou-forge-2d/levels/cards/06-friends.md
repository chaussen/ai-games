# Isle 6 of 23: Friends 月月为朋   (id `friends`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `friends` |
| name / cn | `Friends` / `月月为朋` |
| goal `want` | **朋** (月 to the LEFT of 月 makes 朋). The goal never lies on the isle: the player forges it |
| biome / pal | `light` / `night` |
| size | width **42-46**, height **14-16** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 月 ×2  云 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | cliff, river, shade; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **云** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **cliff**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** cave and pillar
- **Modules to start from** (`levels/reference/PATTERNS.md`): G1 pillar, H1 cave with curtain. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A tall rock pillar, 6 high, with a ledge on top. A 云 lies at its foot: set it down, stand on it, and it carries you up. A shade curtain hangs in a short cave before the pillar (the goal pieces 月 are light: they shine it away).
- **Suggested beats, in play order:** bank → river → shade → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the pillar (a `C` block 6 high) lists ["云"]. The water is a `~` hole of 3 or less with NO `_` over it (no stone here spans a gap); the player leaps it.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 14 high, with a flat run of 12 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/friends.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/friends.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/friends.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
