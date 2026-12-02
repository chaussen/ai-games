# Prompt: fix a draft that failed   (paste this, fill the brackets)

---
Continue the work on the isle `ID` in `games/tongzhou-forge-2d` (you or another model laid out `levels/drafts/ID.js`). Read `levels/cards/NN-ID.md` and `levels/reference/CHEATSHEET.md` first.

It failed because: **[paste the checker's FAIL lines, or the reviewer's gate failures and lowest scores]**

Fix exactly those problems and nothing else. Run `node tools/check-level.mjs --show levels/drafts/ID.js` until it passes. Edit only `levels/drafts/ID.js` and `levels/drafts/ID.notes.md` (update the notes if the map changed: the routes, the stones, the cliff answers). Do not "improve" parts that were fine. Final message: what you changed and the new checker line.
---
