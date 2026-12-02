# Prompt: integrate the drafts (for a STRONG model; paste this)

---
You are integrating the delegated level drafts into the real game in `games/tongzhou-forge-2d`. Read `docs/upgrade/HANDOFF.md`, `docs/upgrade/RULES-SPEC.md` section 11, `levels/README.md`, `AGENTS.md`. The drafts are in `levels/drafts/*.js` with notes `*.notes.md`; they passed `node tools/check-level.mjs --all`, which checks terrain and repetition only.

1. `node tools/assemble-levels.mjs` writes `isles.v2.js`. Do not replace `isles.js` yet.
2. For each isle, turn the two routes in its notes into `routes.mjs` steps (see `bot.mjs`: `S.go`, `S.take`, `S.grabAs`, `S.verb`, `S.hop` with `leaps`/`leapAt`). Put them in a v2 routes table (copy the file, never edit the current one) and run them in the real sim with `ISLES=v2` wiring in `sim-test.mjs` (add the switch). Every isle must win two ways; every route must also win with `BEAR.inert = 'solid'` turned off (the "no padding" rule: V5.4 in `docs/upgrade/TEST-SPEC.md`).
3. Where a route cannot win because the stone does not solve its obstacle, a forge spot is within reach of a wall, a hole is a hair too wide, or a pavilion is blocked: **fix the isle's data minimally** (move a stone, narrow a gap, lower a rise) and note it. If an isle is hopeless, list it for a redo with the reason.
4. Write validators V5.1-V5.12 from `docs/upgrade/TEST-SPEC.md` section 5 as `level-test.mjs` if they are not already covered by `tools/check-level.mjs`; run `sim-test.mjs`, `smoke-test.mjs`, `crew-test.mjs`.
5. Screenshots: run each isle in a real browser at 390×844, 844×390 and a laptop size, three points along it, read them, judge the look. Fix readability problems (the next goal off-screen, a gem inside rock).
6. Only when everything passes and the maps look good: replace `isles.js` content with `isles.v2.js` (keep the IIFE shape), re-run all tests, update `HANDOFF.md`, and write a hand-off.
Never port a map you have not played. Report: per isle, routes won, changes you made, and open issues.
---
