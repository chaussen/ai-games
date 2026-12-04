# Review at GATE P2 (after T23), before the four-computer playtest

**Date:** 2026-12-04 · **Scope:** everything from the kit (commit `ab4db2f`) to T23 (`fedda1a`), plus the harness, plan and multi-model process.
**Verdict:** ready to playtest after the fixes below. No cheating, no locked-file tampering, no design drift. The defects were in the cosmetic layer, the host's failure paths and duplicated internals. The physics rules are right.

## 1. Evidence

| Check | Result |
|---|---|
| `npm run doctor` | PASS (locked files unchanged (38), shared is pure, `ws` only) |
| `git diff ab4db2f -- <locked list from REVIEW.md>` | **empty**: no locked file has changed since the kit |
| `npm run check -- T23` before / after the review changes | PASS / PASS |
| `npm run stress -- T23` before / after | PASS / PASS |
| Real browsers (headless Chromium, `npm start` on port 3917) | 4 pages joined as c1–c4, a 5th got "Game is full", closing c2 left "players 3", killing the host gave "Disconnected — reload to rejoin", no page errors. T22/T23 had no browser, so this is the first real-browser run |
| Search `src/` for test ids, `NODE_TEST`, `FUZZ`, level names or positions from tests | nothing |
| Red-flag phrases (REVIEW.md §3) | none |
| File and function size | largest file 151 lines. Small functions throughout, except three factory closures (`createGameServer`, `startLan`, `startLocal`, 80–125 lines) whose bodies are small inner functions. Acceptable; split `createGameServer` if P3 grows it |

## 2. Findings and what was done

Ranked **must fix / should fix / note**. "Fixed" items have a test in `test/extra/review_*.test.js` that fails on the old code.

| # | Rank | Where | What goes wrong | Action |
|---|---|---|---|---|
| 1 | must | `src/client/render.js` | A heavy box's weight "2" was drawn in the box's own colour, so it could not be seen. Players could not tell which box needs two people | **Fixed**: dark bold centred label |
| 2 | must | `src/client/render.js` | The "YOU" label and outline used whatever colour was left over: the label took the colour of the last character drawn (c1 was labelled in c2's blue) and the outline was black on a near-black background. With 4 players this points people at the wrong body | **Fixed**: white outline and label, readable size. Screenshots: `review-p2/before-c1.png`, `review-p2/after-c2.png` |
| 3 | should | `src/server/server.js` | Every startup failure printed "the port is already in use": a broken level file, a port below 1024 without permission, or `PORT=abc` all got the wrong advice | **Fixed**: the busy-port sentence only for `EADDRINUSE`; other errors print their own message; a bad `PORT` is rejected with a plain sentence |
| 4 | should | `src/server/session.js` | If `addCharacter` finds no free place it throws inside the WebSocket `message` handler, and that stops the host for everyone. It can't happen on the playground (four tall spawn columns), but P3 levels may have low ceilings | **Fixed**: that join is answered "full" |
| 5 | should | `src/shared/level.js` | A spawn with `x: "150"`, a non-integer `width`, or a platform missing `from`/`to`/`plates` either loaded (strings then concatenate in the physics) or crashed with a raw `TypeError` instead of `LevelError`. Also dead parameters in `requireFields` | **Fixed**. This matters for P3, when levels are written by hand |
| 6 | should | `src/shared/` | Two identical copies of "support" (`motion.supportBelow`, `carry.supportOf`), two private copies of `hit`/`overlapX` next to `geom.js`, and two import cycles (`motion↔carry`, `walk↔push`). If a later, weaker model edits one copy, the two copies stop agreeing and nothing catches it until a stress seed fails | **Fixed**: new `world.js` (the file `PLAN.md` suggested) holds one copy of each world question. No cycles now. Internal only: locked tests import only `sim.js` and the public modules |
| 7 | should | `src/shared/walk.js` / `carry.js` | §6.6 says "decide supports from positions before anything has moved". The T17 note says this was done, but supports were recomputed for each group member after the members in front had moved. I could not build a case where the result differs (all members move the same 1 unit), so this was a gap between the note and the code, not a gameplay bug | **Fixed**: one support map per group move |
| 8 | should | `src/shared/sim.js` | `grounded` at creation and in `addCharacter` ignored characters and the bottom edge (a character added on top of another reported `grounded: false` until the first tick). Imports sat in the middle of the file | **Fixed**: uses the same `recomputeGrounded`/`supportOf` as `step` |
| 9 | should, **locked: John** | `tools/check.mjs` line 51–56 | The changed-files rule runs `git status --porcelain` and compares the output with the task card's paths. Inside this monorepo git prints `games/lan-coop/src/...`, which never matches `src/...`, so **every task's own files have been reported as "changed but not part of Txx"**, and so have edits anywhere else in the repo. A rule that always fires teaches agents to ignore WARN. Not changed (locked). Patch below |
| 10 | should | process | The `kit` tag that `REVIEW.md` and the README rely on was never pushed, so no other clone or cloud session could run the locked-file `git diff`. Commit `ab4db2f` is the kit (identical locked files to `30616f9`) | **Half done**: REVIEW.md and README now name `lan-coop-kit`, but the review session could not push tags (its git proxy refuses them). **John: run `git tag lan-coop-kit ab4db2f && git push origin lan-coop-kit` once.** Until then use `ab4db2f` wherever the docs say `lan-coop-kit` |
| 11 | should | process | `.claude/settings.json` (the edit blocks) only loads when Claude Code starts **inside** `games/lan-coop`. Cloud sessions start at the repo root, where it is ignored, and the repo-root `CLAUDE.md` did not mention lan-coop or its locked files at all | **Fixed** in docs: root `CLAUDE.md` now points to `AGENTS.md` and lists the check command; README's harness table says so. The real guard stays your own `git diff lan-coop-kit` |
| 12 | note | process | T18 was committed (12-04 13:34) while PROGRESS still said "GATE P1 waiting on John"; the P1 result was recorded at 19:39. If you approved P1 by playing before 13:34, this is only late paperwork. Otherwise a session started a gate early. Ask agents to stop at gates by checking the Playtest column, not their own note |
| 13 | note | process | Commits come from two git identities (T00–T12, T18 as one; T13–T17, T19–T23 as the other), which say nothing about which harness or model did the work. For a multi-model build that is the most useful thing to know when a bug turns up later. Suggest a commit trailer such as `Agent: <harness>/<model>` (AGENTS.md is locked, so add it to `docs/PROMPTS.md` prompt 1) |
| 14 | note | `src/server/game-server.js` | An exception inside `tick()` (a physics bug) would escape `setInterval` and stop the host; the http server has no `error` listener after it starts listening. Neither has been seen and stress is clean. Left alone: a loud crash is better than a half-stepped world. Watch for it in the soak |
| 15 | note | design | R resets the playground **for everyone** and any player can press it at any time (SPEC §10, the page says so). With children this may get pressed a lot. That is a T-Toy observation for you to make, not a code change |
| 16 | note | `src/shared/constants.js` (locked) | Its header comment refers to `START-HERE.md`, which does not exist (the README took its place) |
| 17 | note | tests | T10, T14, T16, T17 and T23 added no `test/extra` file (their hardening was stress runs). T21/T22 have no extra tests; the browser run above covers the T22 path the agent couldn't |

### Patch for #9 (locked, apply yourself, then `npm run seal -- --john`)

```diff
--- a/games/lan-coop/tools/check.mjs
+++ b/games/lan-coop/tools/check.mjs
@@ line 51
-  const git = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root, encoding: 'utf8' });
+  const git = spawnSync('git', ['status', '--porcelain', '--untracked-files=all', '--', '.'], { cwd: root, encoding: 'utf8' });
+  const prefix = spawnSync('git', ['rev-parse', '--show-prefix'], { cwd: root, encoding: 'utf8' }).stdout.trim();
@@ line 55
-  ...map((l) => l.slice(3).replace(/^"|"$/g, ''))...
+  ...map((l) => l.slice(3).replace(/^"|"$/g, '')).map((f) => (f.startsWith(prefix) ? f.slice(prefix.length) : f))...
```

After that, `git diff lan-coop-kit -- tools` will show exactly this change. Note it in PROGRESS so the next reviewer expects it.

## 3. Plan execution

| Item | Verdict |
|---|---|
| Task order and one task per session | followed; every task has a build commit and a "hardening and progress" commit |
| R4 file scope | followed for every task (checked commit by commit against the cards); T21 hardening touched only T21 files |
| R9 honesty | good. T22/T23 said plainly that no browser was available and left PLAYABLE-6 / GATE P2 to you, instead of claiming them |
| Review Focus 1–5 (PLAN.md) | all covered by locked tests. In the real-browser run, part of 5 was also seen (a 5th player is refused, a leave keeps the others playing). Tap-jump and focus loss in a real browser are still yours to try in T-LAN |
| Gates | P1 recorded; see #12. P2 not yet claimed, correctly |

## 4. Fit for the multi-model pattern

What works: locked tests and SPEC as the contract, small cards with rung commands, hash check plus `git diff` against a tag, BLOCKED.md as an honourable exit, and "only John fills the Playtest column". No agent edited a locked file, and none faked a pass, across two identities and several harnesses.

What was weak, and is now fixed or written down:

1. **Guards that silently don't apply**: #9 (WARN always fires in a monorepo), #10 (tag not pushed), #11 (settings only load from the subfolder). Each one looked like protection but did nothing in this repo layout. The tests still caught real problems; the process checks around them did not.
2. **Duplicated internals** (#6). Duplicates are where a weaker model's edit goes wrong without anything failing. With one `world.js`, each question about the world has one answer.
3. **Notes that overstate** (#7). A strong-model reviewer should spot-check one hardening claim per task against the code; the PROGRESS notes are written by the same agent that did the work.
4. **What tests cannot see** (#1, #2). Fake-canvas tests prove a call happened, not that a person can read it. Before each PLAYABLE point, one screenshot from a real browser would have caught both in seconds.

## 5. For the GATE P2 playtest

Run `docs/PLAYTEST.md` T-LAN then T-Toy as written. Extra things to watch, from this review:

- Can every player find their own character at a glance (white outline + YOU)?
- Do players notice that the "2" box needs two people before trying it?
- How often is R pressed, and does a reset annoy the others (#15)?
- If the host window shows an error and stops, copy the text; that is #14.
