# Isle 20 of 23: Crowd 三人成众   (id `crowd`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `crowd` |
| name / cn | `Crowd` / `三人成众` |
| goal `want` | **众** (人 ABOVE (on top of) 从 makes 众). The goal never lies on the isle: the player forges it |
| biome / pal | `earth` / `night` |
| size | width **42-46**, height **13-15** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 人 ×3 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | cliff, thorns, gap; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 3 leap(s) |

## What is new for the player here
The tip must name **众** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** ruined stair
- **Modules to start from** (`levels/reference/PATTERNS.md`): F2 ruined stair, E2 cliff h4. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A stair of people: three 人 stack into 从 then 众 (bearing folk can stand on each other, up to 3). A 4-high cliff is climbed by a stack of 3 plus a jump. A ruin of broken steps.
- **Suggested beats, in play order:** bank → gap → thorns → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the cliff lists ["众","从"]. No fire here: thorns must be crossable with a leap or by a ledge route above them.

## What the old isle was like (so you do not repeat it)
It was 42 wide, 13 high, with a flat run of 11 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/crowd.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/crowd.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/crowd.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
