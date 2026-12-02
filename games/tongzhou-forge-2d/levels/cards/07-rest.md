# Isle 7 of 23: Lean on a Tree 人木为休   (id `rest`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `rest` |
| name / cn | `Lean on a Tree` / `人木为休` |
| goal `want` | **休** (人 to the LEFT of 木 makes 休). The goal never lies on the isle: the player forges it |
| biome / pal | `water` / `dusk` |
| size | width **44-48**, height **11-13** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 人  木  水 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | flames, climb; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |
| TWO LEVELS | a second way across the middle third of the isle, at least 3 cells above or below the first (a high ledge path, a low shore path, a canopy, a stair beside the stream). Give the high route its OWN obstacle or cost, or it simply skips the lesson of the isle. The checker walks the terrain and fails you without it |

## What is new for the player here
The tip must name **水** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** river with an islet
- **Modules to start from** (`levels/reference/PATTERNS.md`): B2 islet, D2 flame wall, T1 hill with a tunnel (two levels). Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A wide river with an islet in the middle and a wall of flames guarding the far bank. 水 lies on the islet (pour it on the flames: 泼). Reeds, a low sun.
- **Suggested beats, in play order:** bank → gap → flames → climb   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Flames `F` are 3 high and 1-2 wide in a corridor. Keep the 水 on the near side of the flames.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 26 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/rest.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/rest.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/rest.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
