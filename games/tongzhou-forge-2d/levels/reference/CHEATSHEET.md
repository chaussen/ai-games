# Cheat sheet: everything you need to lay out an isle (one page)

## The map
Rows of characters, **top row first**. One character is one cell, 1 × 1. x runs right, y runs UP from the bottom row (bottom row = y 0).
Width 36-50, height 10-16 (your card gives the exact range). Every row the same length.

| char | is | notes |
|---|---|---|
| `.` | air | |
| `#` | rock | solid. Stand on it, climb it |
| `~` | water | falling in puts you back on the last safe ground (no harm). Holes you jump over |
| `_` | gap a stone fills | **always in the top ground row, with `~` under it.** 木 grows a bridge over the whole run if it is no wider than the stone spans (木 3, 林 5, 森 7); 土 raises a mound (2), 田 (3) |
| `b` | boat deck | the spawn end. 4 or more in one row, floating over `~`: `bbbb` / `~~~~` |
| `T` | thorns | solid wall. 火 burns it |
| `F` | flames | solid wall. 水 puts it out, 土 smothers it |
| `S` | shade | solid wall. Light (日 月 明 …) shines it away |
| `C` | sheer cliff | smooth face. Answered by a **build** at its foot: 木 林 森 trunk, 土 田 ramp, 山 peak, 人 从 众 stack, 云 lift, 风 updraft |
| `R` | boulder | 火 then 水 cracks it |
| `D` | wooden gate | 金 chops it, 火 burns it (and burns wood nearby, such as your bridge) |
| `M` | iron bars | 火 melts them |
| `L` | embers | not solid, they hurt. 水 gives 3 s of steam to cross, 土 covers them |
| `W` | current | not solid. Carries loose stones sideways (toward lower x). 土 dams it; 石 holds |
| `V` | vent | with a 风 stone beside it, an updraft lifts you |

Never write `w` or `e` (the game makes them). `clouds: []` always.

## What the player can do (cells)
| | |
|---|---|
| walk / run | 4.6 cells per second (3.8 when carrying a stone) |
| plain jump | up **1** cell (apex 1.65). Across: a gap of **2** empty cells |
| jump + leap (轻功) | up **3** cells (apex about 3.5), once per charge. Across: a gap of **3**. Gems and rock sides refill leaps |
| tall rock `#` | up to 3 high is fine. **4 or more is a cliff** (`C`) and needs an answer |
| headroom | the player is 1.2 tall: a tunnel needs 2 cells of air (3 if you want a jump inside) |
| throw | about 4-5 cells on the flat |
| stone | 1 cell, solid |
| reach | an element works within **1.3** cells of its target (2.6 for 炎 焚 淋 明 昌 杲 雨) |

Obstacles `T F S D M R` should be **3 high** (the checker warns under 3: a jump and a leap clears 2).

## Answers to a cliff (`answers` in the draft)
`answers: { '16': ['木', '土'] }`: the key is the **leftmost column** of the `C` block, as text. List the glyphs that answer it **and lie on the isle (or can be forged from what lies there, or written)**.
A build reaches its height **plus 2** (a jump and a leap from the top): 木 3 → cliffs up to 5; 林 5 → 7; 森 7 → 8 max; 土 2 → 4; 田 3 → 5; 山 5 → 7; 云 6; 人 1 / 从 2 / 众 3 (stacked folk); 风 a vent.
Stacking 口 十 日 月 水 火 金 does NOT work: only bearing glyphs (木 林 森 土 田 山 人 从 众 石) hold weight above one stone.

## Stones, writing and regrowing
- `stones: [['木', 11.5], ...]`: a character and its x; it drops onto whatever is under it. It must lie on level ground, not over a hole.
- **The goal character never lies on the isle**; the player forges it. The goal's two pieces must both be obtainable.
- `regrow: true` (default): a used-up stone grows back at its spot after 3.5 s, once nothing is standing there.
- **The player can WRITE any character on any isle** (the 书 button; ink: 2 drops, one returns per 15 s, 1 s between writes, 2 written stones at a time). So "find the right stone" is never the puzzle. **The puzzle is: know what a character does, choose, order the steps, and ration ink.** Make obstacles that need *different* answers in a short stretch (so two drops are not enough), or in the right order, or while something counts down (steam lasts 3 s).
- `write: ['木']` only on the two writing isles; the card says so.

## Entities
- `spawn`: x over the deck (e.g. deck in columns 36-39, spawn 37.5). The air above must be clear.
- `pavilion`: x on level ground with 3 free cells above, at least 40% of the width from the spawn.
- `gems: [[x, y], ...]`: 3-6 per isle, in the air (y up from the bottom). They show the way and refill 轻功. Put one where a skilled player is rewarded, one beside each obstacle, none inside solid rock.
- `glow: [[x, y]]`: dusk-only gems (only where the card asks).
- `tip`: shown once when the isle opens. 1-2 sentences. Only Chinese characters the game already has (`vendor/MaShanZheng-subset.chars.txt`); each Chinese character carries its pinyin and English meaning: "金 jīn metal chops wood".
- `beats`: 3-5 names from: bank gap river thorns flames shade cliff gate bars embers current vent boulder overhang climb drop ledge. Never the same twice in a row. They should be things the map really shows.
- `answers`: see above. `signature`: one sentence, the memorable moment.

## Hole or gap?
- `_` over `~` = a gap a stone can bridge (木 / 林 / 森 / 土 / 田). You need such a stone on the isle, wide enough.
- `~` alone (no `_`) = a water hole the player can only jump or leap, 3 wide at most. Use it where the isle has no bridging stone.

## What the checker catches (so you do not have to)
Wrong sizes, uneven rows, a bad deck or spawn, the pavilion over a hole, flat ground (more than 8 flat columns in a row; fewer than 4 different ground heights), a rock wall higher than 3 that is not a declared cliff, a gap with no stone to bridge it, a cliff with no answer, thorns/flames/etc. under 3 high, three of the same obstacle in a row, a terrain that cannot be crossed (hole wider than 4, an island with no way on), an isle too like the old one or like another draft.
It does **not** check that your stones solve your obstacles. Think it through and write it in the notes: a strong model plays it later.

## Common mistakes
1. Pasting modules unchanged. Change them: move the obstacle, add a ledge, stretch a stretch, drop a gem on a high spot.
2. Putting the answer in the obstacle's face: the stone lying right beside the thorns. Put it **before** the hollow so it is seen first and carried.
3. A `_` gap with no stone wide enough lying on the isle. Narrow the gap or add the stone.
4. A pavilion on the same level as the spawn after a flat run. Make the last 10 cells a climb.
5. Every beat a gap. Look at the card's suggested order.
6. Flat 12-cell bank. Break it with a step, a boulder-sized rise, a pit.
