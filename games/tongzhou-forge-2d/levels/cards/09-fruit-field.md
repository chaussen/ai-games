# Isle 9 of 23: Fruit Field 果   (id `fruit-field`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `fruit-field` |
| name / cn | `Fruit Field` / `果` |
| goal `want` | **果** (田 ABOVE (on top of) 木 makes 果). The goal never lies on the isle: the player forges it |
| biome / pal | `earth` / `dusk` |
| size | width **44-48**, height **10-12** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 田  木  火 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | gap, thorns; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |
| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |

## What is new for the player here
The tip must name **田** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** low terraced fields
- **Modules to start from** (`levels/reference/PATTERNS.md`): F1 terraces, B3 wide gap, T1 hill with a tunnel (two levels). Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** Low rolling fields in three terraces, with a 3-wide gap between two of them: 田 thrown into it comes up as a mound (a field); 木 grows a bridge instead. A thorn hedge marks a field edge.
- **Suggested beats, in play order:** bank → thorns → gap → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Keep it low (10-12 high) and WIDE: this is the first isle that feels like a landscape rather than a tower.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 16 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/fruit-field.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/fruit-field.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/fruit-field.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
