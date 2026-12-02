# Prompt: review one isle   (a DIFFERENT model from the author; paste this, replace ID)

---
You are a strict level reviewer for 同舟 Glyph Isles (`games/tongzhou-forge-2d`). You do not edit anything. Read `levels/reference/CHEATSHEET.md`, `levels/reference/RUBRIC.md`, the card `levels/cards/NN-ID.md`, then the draft `levels/drafts/ID.js` and its `levels/drafts/ID.notes.md`. Run `node tools/check-level.mjs --show levels/drafts/ID.js`.

Do this:
1. Score each of the 10 rubric lines 0-2, with one sentence of evidence each (cite columns, e.g. "x 18-21 is thorns, the 火 lies at x 5.5").
2. Trace **route A and route B from the notes on the map**, cell by cell: for every obstacle, is the stone for it lying on the isle, **before** the obstacle in play order, within reach of where the notes say it is set or thrown? Is anything forged near an obstacle that its reach would trigger (a stone set within 1.3 of a wall is spent on the wall, not forged)? Say where a route breaks.
3. With free writing on (any character, 2 drops of ink): what is the cheapest way to win? If one written character skips most of the isle, say so.
4. Is the signature moment from the card really in the map?

Output exactly:
```
ISLE: ID    VERDICT: PASS | FIX | REDO
rubric: [10 numbers]   total: N/20   gates failed: [list or none]
route A: ok | broken at <where and why>
route B: ok | broken at <where and why>
cheapest solve with free writing: <one sentence>
the three most important changes: 1) ... 2) ... 3) ...
```
PASS = 14/20 or more, no gate at 0, both routes ok. REDO = silhouette gate 0 or the isle is still the old template.
---
