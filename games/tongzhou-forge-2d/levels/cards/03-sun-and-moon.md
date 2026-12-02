# Isle 3 of 23: Sun and Moon 日月同明   (id `sun-and-moon`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `sun-and-moon` |
| name / cn | `Sun and Moon` / `日月同明` |
| goal `want` | **明** (日 to the LEFT of 月 makes 明). The goal never lies on the isle: the player forges it |
| biome / pal | `light` / `night` |
| size | width **44-48**, height **12-14** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 火  木  日  月 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | thorns, gap; at least **4** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |
| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |

## What is new for the player here
The tip must name **火** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **thorns**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** hollow valley
- **Modules to start from** (`levels/reference/PATTERNS.md`): C1 valley, D1 thorn bush, T1 hill with a tunnel (two levels). Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A lantern-lit hollow: the path drops into a valley whose floor is full of thorns, and climbs the far side. The 火 stone lies on the rim, so the player SEES the thorns from above before reaching them. Thorns are a verb lesson: 火 is delivered (thrown or set within reach, or the GRAB verb 点), not carried past.
- **Suggested beats, in play order:** bank → gap → drop → thorns → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Thorn hedge `T` cells are 2-3 high across the valley floor path. 日 and 月 (the goal pieces) lie on opposite sides of the valley.

## What the old isle was like (so you do not repeat it)
It was 46 wide, 13 high, with a flat run of 14 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/sun-and-moon.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/sun-and-moon.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/sun-and-moon.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
