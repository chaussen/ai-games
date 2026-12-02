# Isle 13 of 23: Partner 伙   (id `partner`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `partner` |
| name / cn | `Partner` / `伙` |
| goal `want` | **伙** (人 to the LEFT of 火 makes 伙). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `night` |
| size | width **44-48**, height **12-14** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 人  火  木  金 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | thorns, gate, gap; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |
| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |

## What is new for the player here
The tip must name **火** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** long corridor with shoulders
- **Modules to start from** (`levels/reference/PATTERNS.md`): D1 thorn bush, I1 gate, B3 wide gap, T1 hill with a tunnel (two levels). Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** Order matters: the thorns sit right beside the place you would bridge. Burn the thorns BEFORE you grow the bridge or the fire takes the bridge too. A long corridor with rocky shoulders, a gate at the end of the bridge.
- **Suggested beats, in play order:** bank → thorns → gap → gate → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Make the thorns 2 cells from the gap edge so the counter (fire burns wood within reach) is a real decision.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 20 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/partner.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/partner.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/partner.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
