# Isle 5 of 23: Old Leaf 十口为古   (id `old-leaf`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `old-leaf` |
| name / cn | `Old Leaf` / `十口为古` |
| goal `want` | **古** (十 ABOVE (on top of) 口 makes 古). The goal never lies on the isle: the player forges it |
| biome / pal | `earth` / `dusk` |
| size | width **40-44**, height **12-14** rows |
| direction | the boat is on the LEFT, the pavilion to the RIGHT (the player walks right). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 口  十  土 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | cliff, climb; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **土** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate."). 

## The look of the isle (this is where the variety comes from)
- **Texture:** terraces
- **Modules to start from** (`levels/reference/PATTERNS.md`): F1 terraces, E2 cliff h4. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A terraced hillside: three stairs of terraces, the last riser a 4-high sheer cliff. 口 and 十 lie on the terrace below, tempting the player to stack them (they slide off: inert stones cannot carry height). 土 lies on the first terrace; set it at the foot and an earth ramp rises.
- **Suggested beats, in play order:** bank → climb → gap → cliff   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the 4-high cliff lists ["土"] (土 2 + jump and leap reaches 4). Add one gap or a thorn patch on a lower terrace so there are 3 kinds.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 14 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/old-leaf.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/old-leaf.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/old-leaf.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
