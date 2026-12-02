# Prompt: lay out one isle   (paste this, replace NN and ID)

---
You are laying out ONE level for a 2D side-view platformer called 同舟 Glyph Isles (a Chinese-character game for children). You work in the folder `games/tongzhou-forge-2d` of this repository. You have a checker you must run. Take your time: the goal is an isle that is NOT boring.

**Read, in this order, and nothing else:**
1. `levels/README.md`
2. `levels/reference/CHEATSHEET.md`
3. `levels/reference/RUBRIC.md`
4. `levels/reference/PATTERNS.md` (a library of terrain modules), and `levels/reference/example-isle.js` (a finished example)
5. **Your card: `levels/cards/NN-ID.md`**. It is your whole assignment.

**Do:**
1. Pick the modules your card names. Run `node tools/assemble-modules.mjs <ids> --height <N> [--mirror]` (use `--mirror` when the card says the boat is on the RIGHT; add `~` after a module id, like `A2~`, to flip it into a descent). Paste the printed `map` rows into `levels/drafts/ID.js`, which you create by copying `levels/drafts/TEMPLATE.js`.
2. **Then change the terrain by hand.** It must not be a plain stack of modules: move obstacles, add a ledge, add a cliff face, stretch or shrink stretches, make the signature moment from your card really happen. Keep every row the same length and keep the width and height your card allows. Adding or deleting columns is fine (do it in every row).
3. Fill in the other fields exactly as the template says (spawn, pavilion, stones, gems, tip, beats, answers, signature).
4. Run `node tools/check-level.mjs --show levels/drafts/ID.js`. Read every FAIL and WARN line and fix them. Repeat until it prints PASS and every remaining WARN is one you can justify in the notes.
5. Before you finish, answer the rubric (`levels/reference/RUBRIC.md`) honestly in your head. If the ground line is a flat bank, or the signature moment from the card is not in the map, you are not done, whatever the checker says.
6. Create `levels/drafts/ID.notes.md` from `levels/drafts/NOTES-TEMPLATE.md` and fill in every heading. In "Two ways to win" write each route as concrete steps: which stone, picked up where, set or thrown where.

**Hard rules:**
- Create only `levels/drafts/ID.js` and `levels/drafts/ID.notes.md`. Change no other file.
- The fixed fields on your card (id, name, cn, want, biome) must be copied exactly.
- Only the characters and cells in the cheat sheet. Do not invent obstacles or fields.
- The player can WRITE any character with 2 drops of ink. Make sure the isle is still a puzzle (RUBRIC line 8).
- If the card cannot be satisfied, do not fudge: write what is impossible in the notes and in your final message.

**Final message:** the path of your two files, the last checker output (PASS/FAIL line and any WARN), one sentence for the signature moment, and any doubt.
---
