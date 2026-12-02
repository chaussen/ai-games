# Isle 4 of 23: Dawn 杲   (id `dawn`)

> Read `levels/README.md` and `levels/reference/CHEATSHEET.md` first. This card is your whole assignment. Do not touch any file except the two named at the bottom.

## Fixed (the checker enforces these)
| | |
|---|---|
| id | `dawn` |
| name / cn | `Dawn` / `杲` |
| goal `want` | **杲** (日 ABOVE (on top of) 木 makes 杲). The goal never lies on the isle: the player forges it |
| biome / pal | `wood` / `dusk` |
| size | width **42-46**, height **13-15** rows |
| direction | the boat is on the RIGHT, the pavilion to the LEFT (the player walks left). The boat deck (`bbbb`, 4+ cells, one row) is at the spawn end; `spawn` is over it |
| pavilion | at least 40% of the width away from the spawn, on level ground with 3 cells of air above |
| stones that must exist | 木  日 (lying on the isle); you may add nothing else unless the card says so | 
| must contain (kinds of obstacle) | cliff, gap; at least **3** different kinds in all |
| leaps | the easiest route over the bare terrain needs at most 2 leap(s) |
| glow gems | at least one dusk glow-gem in `glow` |

## What is new for the player here
The tip must name **木** (pinyin and meaning in the form "金 jīn metal chops wood: set it to the gate.").  It debuts the obstacle **cliff**: put the first one on a calm stretch (no other obstacle within 6 cells before it), in view, with the answer lying close by.

## The look of the isle (this is where the variety comes from)
- **Texture:** stepped cliff terraces
- **Modules to start from** (`levels/reference/PATTERNS.md`): E1 cliff h3, B1 one-gap river. Stretch, mirror, stack and combine them; do not paste them unchanged.
- **Signature (the one thing a player will remember):** The first sheer cliff in the game, 3 high, with a 木 lying at its foot (a harmless first example: throw or set the 木 at the foot and a trunk grows up the face). 日 lies on the ledge above. A dusk-only glow-gem sits somewhere you only see at dusk.
- **Suggested beats, in play order:** bank → gap → cliff → ledge   (you may change the order; keep 3-5 beats, never the same kind twice in a row)
- **Notes:** answers: the cliff keyed by its left column lists ["木"]. Ledge on top is wide enough to stand on (3+ cells).

## What the old isle was like (so you do not repeat it)
It was 40 wide, 15 high, with a flat run of 24 cells in a row and one or two obstacles in a straight line. Yours must have **different ground heights (4+ levels), no flat run over 8, and at least one vertical beat and one crossing beat**. Do not open the old isle: your ground profile must differ from it by 1.5 cells on average or the checker fails you.

## Deliver
1. `levels/drafts/dawn.js`: copy `levels/drafts/TEMPLATE.js` and fill it in. Run `node tools/check-level.mjs --show levels/drafts/dawn.js` until it prints PASS with no WARN you cannot justify.
2. `levels/drafts/dawn.notes.md`: copy `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading.
