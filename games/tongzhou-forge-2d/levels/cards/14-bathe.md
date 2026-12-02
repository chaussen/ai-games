# Isle 14 of 23: Bathe 沐   (id `bathe`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `bathe` |
| name / cn | `Bathe` / `沐` |
| goal `want` | **沐** (水 to the LEFT of 木 makes 沐). The goal never lies on the isle: the player forges it |
| biome / pal | `water` / `dusk` |
| size | width **44-48**, height **12-14** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 水  木  石  土 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | current, flames, gap; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |
| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |

## What is new for the player here
The tip must name **石** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **current**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** waterfall
- **Modules to start from** (`levels/reference/PATTERNS.md`): J1 current, D2 flame wall, T1 hill with a tunnel (two levels). Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A waterfall: a current `W` sweeping loose stones downstream (to the left, unless you set "flow"). A 石 stone holds against the stream; a 土 dam stops it. The first current is 1 cell wide and harmless.
- **Suggested beats, in play order:** bank → current → gap → flames   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Current `W` cells are a vertical column in the air with a floor under them. Do not put gems in the current.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 20 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/bathe.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/bathe.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/bathe.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
