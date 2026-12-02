# Isle 12 of 23: Apricot 杏   (id `apricot`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `apricot` |
| name / cn | `Apricot` / `杏` |
| goal `want` | **杏** (木 ABOVE (on top of) 口 makes 杏). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `night` |
| size | width **40-44**, height **11-13** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木  口  金  火 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | gate, gap, thorns; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |

## What is new for the player here
The tip must name **金** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **gate**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** wooden fence line
- **Modules to start from** (`levels/reference/PATTERNS.md`): I1 gate, B1 one-gap river. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** A wooden gate `D` beside a wooden bridge. 金 lies right next to the gate (a calm first example). The trap: fire also burns the gate, but it burns your bridge too, so the player must pick: chop the gate with 金 (砍) or burn it and lose the bridge.
- **Suggested beats, in play order:** bank → gate → gap → thorns   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** Gate `D` is 3 high across a path. Put the 木 bridge spot within 2 cells of the gate so the cost is real.

## What the old isle was like (so you do not repeat it)
It was 40 wide, 11 high, with a flat run of 9 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/apricot.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/apricot.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/apricot.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
