# LAN Co-op, stage P3 (first level): plan for the next batch

> **For agentic workers:** this is the plan for *writing* the P3 kit and then building it card by card. Coding agents do **not** work from this file: they work from `tasks/Txx.md` once the kit is sealed. `AGENTS.md` wins over any skill: one task per session, progress in `PROGRESS.md`.

**Goal:** Turn the playground into a level with a goal (get the key, bring everyone to the door), with falls and returns, and run T-Level (`DESIGN.md` §7) on it.

**Architecture:** Same as P1–P2. The new rules go in `src/shared/` as plain integer data on the world, so the host, the local page and the tests get them through `sim.js`. Player pages only draw the extra fields. Falls are made by taking bodies **out of** `world.chars` / `world.boxes`, so the P1 physics files (`walk`, `push`, `jump`, `plates`, `motion`) do not change.

**Tech Stack:** unchanged (Node 20.11+, ES modules, `node:test`, `ws` only, 2D canvas, no build step).

**Spec:** `docs/DESIGN.md` §5.2–§5.4 and §7 (T-Level). The kit adds SPEC §14–§17 and amends §4, §5, §6.1, §8, §9, §12, §13.

**Date:** 2026-12-05 · **State:** decisions D2–D7 accepted as recommended (John, 2026-12-05). **Batch 0 is done** (sealed by the kit session on John's explicit authorization): cards T24–T31 are open. **Updated 2026-12-06:** D1 delivered — the T-Toy findings are recorded in `docs/PLAYTEST.md` (findings only), so batch 2 is unblocked; **D8 added by John** after PLAYABLE-7 and **accepted the same day after PLAYABLE-8**, so it needs a locked-file change and a re-seal **after** the T31 card (§2, §2b) — T31 was taken against the sealed 2 s rule by John's choice to keep building.

## 1. Where we are

| Item | State |
|---|---|
| T00–T23 | done, `check` + `stress` PASS, reviewed (`REVIEW-P2.md`) |
| GATE P1 | PASS |
| GATE P2 (T-LAN, T-Toy) | **PASS**, reported by John on 2026-12-05; the findings are now in the repo — `docs/PLAYTEST.md`, GATE P2 section, recorded 2026-12-06 on build `08fe447` (findings only, no session facts; one group played, and the T-Toy bar was relaxed to one group by John the same day — **D9**) |
| Left from the P2 review | `tools/check.mjs` WARN patch (#9): **applied in the P3 kit**. Tags (#10): dropped by John; reviewers diff against the last seal commit instead (`docs/REVIEW.md`) |
| T24–T31 (batch 0, P3a) | **all done** on 2026-12-06 — `npm run check -- T31` PASS (`locked files unchanged (46)`) and `npm run stress -- T31` PASS. Both PLAYABLE sheets after this batch are filled: PLAYABLE-7 (local, `testbed`) and PLAYABLE-8 (two windows over LAN). **P3a's cards are finished**; what is left in P3 is the first real level (P3b: L1 with the design session + John, then T32) and GATE P3. D8 is accepted and is John's own change, after the T31 card (§2) |

## 2. Decisions for John (each has a recommendation, in force unless you change it)

| # | Question | Recommendation | Why it matters |
|---|---|---|---|
| D1 | The T-Toy sheets (tricks, games, what players did **for** and **to** each other, what they tried that the physics did not allow) | **Delivered 2026-12-06** by John as a findings-only summary, now in `docs/PLAYTEST.md` (GATE P2, part 2). Batch 2 is unblocked; the level brief is §6 L1 | `DESIGN.md` §5.3: the layout is drawn **from what T-Toy players did** |
| D2 | R resets the level for everyone at once (REVIEW-P2 #15). With a goal, one stray R throws away everyone's progress | Keep R on the local page. On the LAN page, R must be **held 1 s** (a bar fills in the HUD); release earlier cancels. Change nothing if T-Toy showed R was rarely pressed by accident | Design §5.4 asks for a team reset button; it does not say how hard it is to press |
| D3 | Can the key be passed from one character to another? | **No** in P3: the carrier keeps it until they fall, leave, or the level resets. Revisit after T-Level if groups try to pass it | Passing needs a rule (touch? a key?) that the design does not give. Keeping it out keeps G3 simple |
| D4 | What happens when the level is finished? | The world keeps running; the screen shows **"Level complete! Hold R to play again"**. No score, timer, menu or next level | Design non-goals: no scores, menus. Only one level exists |
| D5 | How a lost box comes back | Same delay as a character (2 s), then to its level place; if that place is occupied, it waits until clear | Design §5.4 gives the rule but no delay |
| D6 | Pits: how a body leaves the level | A level can say `"bottom": "open"`. Then a body touching the bottom edge at the end of a tick has fallen. Levels without it (the playground, every P1/P2 test) keep a solid bottom edge | Keeps all P1/P2 physics and tests valid; a fall needs no new movement rule |
| D7 | Split P3 into two kit drops | **Yes.** P3a = rules (key, door, falls, returns, drawing, network) on a small ready-made `testbed.json`. P3b = the real first level, drawn after D1 | Lets the coding pool start now; the layout is a design job, not a coding job |
| D8 | After a fall, is the 2 s wait right? (John, after PLAYABLE-7, 2026-12-06) | **No wait.** John's words: "fall and reborn shouldn't need to wait for 2 seconds. it can just fall from the same spot. ie bottom to top and gameplay continues. this fits casual style better." So: re-enter at the top of the level at the **same x** where it fell out, on the next tick, still falling. Boxes the same. No countdown in the HUD | Supersedes the delay half of D5. Needs John's own change and a re-seal: `constants.js` `FALL_RETURN_TICKS` / `BOX_RETURN_TICKS` are locked (R1), SPEC §14 changes the return rule, and the locked tests that pin the old one must be amended — `t26_falls` (`back = tick + FALL_RETURN_TICKS`), `t27_returns` ("comes back at its own spawn exactly FALL_RETURN_TICKS later"), `t31_lan_level` (the HUD "you fell… back in 2 s" rows), `t30_render_level` (it waits up to 240 frames for a fall), `t31_soak_level` (it counts falls). **It was NOT done before the T31 card:** John said to keep building, so T31 was taken against the sealed 2 s rule on 2026-12-06 and its locked tests pin the countdown. When D8 lands, those tests are amended and re-sealed afterwards — that part of the test-writing is done twice, and it is recorded here so nobody reads the T31 pass as a clean one. **How the body gets back (John, same day):** "falling from the same spot means the character can move in the mid-air to land on a ground. you can make the drifts to the closest ground or let player to control the falling." → **a character re-enters at the top of the level at the same x, still falling, and its own keys steer it in mid-air** — the existing movement rules already move a body in the air, so this adds no new rule. From the top of an 1800-tall level a fall takes about 75 ticks (gravity 1 per tick, `MAX_FALL` 30), which is about **740 units — seven character widths — of steering room**, so landing on the nearest ground is easy; a shorter fall gives proportionally less, which is what makes aim a small skill rather than a chore. If a player steers nowhere, the body falls out again and loops: it still counts as `out`, so no one is dropped from a session, but the fall must be **visible** on the page for the steering to mean anything. **A box cannot steer**, so for boxes keep D5's second half: it comes back at its place in the level (no drift, no loop). If the "bottom to top" picture is wanted for boxes too, the only honest option is a deterministic drift to the nearest solid below — that needs a new number (drift speed) and adds a rule the design does not give, so prefer the place. **Decision accepted by John on 2026-12-06, after the T31 card:** change it now (no wait, back in at the same x from the top, still falling), amend the locked tests and re-seal afterwards. The edit is John's alone — R1 locks `constants.js`, SPEC §14 and `test/locked/`, and R2 keeps `npm run seal` his — so it is a John-led change, not an agent one. |

| D9 | The T-Toy sheet's GO bar — 2 of 3 groups playing 5 minutes and inventing something (after the T-Toy sitting, 2026-12-06) | **Relax it to one group.** John's words: "not enough value to play multiple rounds due to the content limit." One group that plays on for 5 minutes by their own choice, needs no prompting, and invents something of their own is enough to pass. GATE P3's T-Level bar (three groups, at least two finishing without being told the method) is **not** relaxed | The toy is thin on content (§2b), so a second and third group would tell us almost nothing and cost three times the sitting. What the record now supports is "the toy keeps people playing", not "how many ways a group can play" — T-Level has to ask that again, on a level that does have content |

**How D8 is applied (asked of John on 2026-12-06 after PLAYABLE-8; his words: "you can seal it").** The order matters, because a half-done change turns the tests that pin the old rule red (R9/R10 would read that as a broken build, not as work in progress):

1. `src/shared/constants.js` — `FALL_RETURN_TICKS` and `BOX_RETURN_TICKS` to 0. Locked (R1), so this is John's edit; nothing an agent runs can substitute for it.
2. `docs/SPEC.md` §14 (and the HUD rows in §13 / §14.3) — the new return rule in the spec's own words: a body that falls out re-enters at the **top of the level at the same x**, on the next tick, **still falling**, and is steered by its own keys in the air; a box returns to its place; there is **no countdown**.
3. The locked tests that pin the old rule are amended with it — `t26_falls`, `t27_returns`, `t31_lan_level` (its HUD rows), `t30_render_level`, `t31_soak_level` — and `test/MANIFEST.sha256` is rewritten by the seal, never by hand.
4. `npm run seal` — John's alone (R2).

**What comes after the new seal** is ordinary card work, in a fresh session, and an agent can do it: `src/shared/sim.js` and `src/shared/world.js` are *not* locked, so the "same x, from the top, still falling" placement is their edit, and the page's countdown string in `src/client/lan-app.js` (`fallText()` reading `body.back`) loses its countdown half. They cannot be taken **before** the seal: today's locked tests pin a body coming back at its own spawn a fixed number of ticks later, so changing that first would leave a red build with no way to re-seal it.

## 2b. Facts from real play (development notes — they change what we build, not what we test)

- **Network delay is almost none within the home Wi-Fi environment** — usual and worst alike (John, second T-LAN sitting, 2026-12-06). The net code needs no extra smoothing for this setting; the reconciliation in P1–P2 is already enough. This is a fact about the home network, not a proof about schools or guest Wi-Fi.
- **The toy is thin on content.** Players keep playing and reach for shared pushes, standing on each other, a plate and a lift — but they invent no games of their own, and one group settled on restarts as their bit. So the **level** has to carry the interest; the playground does not. John's words: "there is really limited content to play with. i prefer at least a complete level with multiple platforms and a bit challenge to give more value on playtest."
- **Layout lessons from `testbed`** (see `docs/PLAYTEST.md` PLAYABLE-7 findings 1 and 2). They apply to `level1`: a plate's thickness puts anything parked on it above the level of a platform that stops beside it, so box-and-lift handoffs need the two surfaces level; and jump forgiveness (`JUMP_BUFFER_TICKS`, `COYOTE_TICKS`) plus a 153-unit jump reach means a gap must be measured against that reach, otherwise one player skips the co-op route and G5 is broken.

## 3. The P3 rules the kit will specify (summary of SPEC §14–§17)

| Rule | Exact form |
|---|---|
| Level format (§4 amended) | Optional `"bottom": "ground" \| "open"` (default `ground`). Optional `"key": {x,y,w,h}` and `"door": {x,y,w,h}`: both or neither; inside the world; key and door do not overlap a solid or a platform at `from`. With `bottom: open`, every spawn must have a solid somewhere below it (`overlapX > 0`), else `LevelError` mentioning `spawn` |
| World (§5 amended) | New fields: `out: [{id, kind: "char"\|"box", back}]` (back = tick it returns), `key: {x,y,w,h,carrier}` or `null`, `finished: false \| <tick>`. A body that is out is **not** in `chars` / `boxes` |
| Snapshot (§5 amended) | Adds `out: [{id, kind, back}]`, `key: {x,y,w,h,carrier}` or `null`, `finished: <bool>`. Still exact keys |
| Tick order (§6.1 amended) | New step **1b Returns** (after `tick += 1`). New step **6b Level events**: falls, then key, then finish. The P1 steps 2–6 are unchanged |
| Fall (§14) | Step 6b: with `bottom: open`, every body with `y + h === height` goes out, `back = tick + FALL_RETURN_TICKS` (boxes: `BOX_RETURN_TICKS`). Then plates are recomputed. Riders of a fallen body fall by normal gravity next tick |
| Return (§14) | Step 1b, in `out` order: a character whose `back <= tick` returns by the `addCharacter` placement rule (own spawn, up 100 at a time, then other spawns) with `vy 0`, jump state cleared; no free place → try again next tick. A box returns to its level rect only if that rect overlaps nothing; else it waits |
| Ids (§14) | `addCharacter`, `removeCharacter`, `resetWorld`, `createWorld` id checks count characters in `out` too. `removeCharacter` removes from `out` as well. `resetWorld` brings every id back at its spawn |
| Key (§15) | Step 6b, after falls: if the key has no carrier, the in-play character with the lowest id whose rect `overlaps` the key collects it. If the carrier is out or removed, `carrier = null` and the key is back at its level rect. Not solid; never moves the carrier |
| Finish (§15) | Step 6b, last: if not yet finished, the key has a carrier, no character is out, and **every** character `overlaps` the door → `finished = tick`. It stays set until reset |
| Drawing (§16) | Order adds (7) door, (8) key: at home, or centred above its carrier. Out characters are not drawn. Finished → the text `Level complete`. Flat shapes only |
| Network (§17) | `PROTOCOL_VERSION` 2; `state` carries the new snapshot fields; level chosen by `LEVEL` env (`npm start`, default `playground` until batch 2) and `?level=` on the local page, both through the existing §11 allow-list. HUD: `You fell — back in 2 s`, `Level complete`, and D2's hold-to-reset bar |
| Constants (locked) | `FALL_RETURN_TICKS = 120`, `BOX_RETURN_TICKS = 120`, `RESET_HOLD_MS = 1000`, `PROTOCOL_VERSION = 2` |

What stays out of P3: the helper (`bot.js`, P4), key passing (D3), ropes and no-touch rules, more than one level, scores, timers, sound, art.

## 4. Batch 0: write the P3a kit (one strong-model session, then John)

**Done 2026-12-05.** What the kit session did, step by step, is in the table; the outcome is below it.

Same as the P2 kit: SPEC and locked tests are the contract, checked against a private reference build before sealing.

| Step | Who | Action | Done when |
|---|---|---|---|
| K1 | John | Answer D2–D7 (D1 can come later) | answers in the chat or in this file |
| K2 | kit session | Append the P3 decisions to `DESIGN.md` (new LC-D012…) and write SPEC §14–§17 plus the amendments in section 3 | John has read the SPEC diff |
| K3 | kit session | Tools: apply the REVIEW-P2 #9 patch to `tools/check.mjs`; add T24–T31 to `tools/tasks.json`; add the four constants and fix the `START-HERE.md` comment in `constants.js` | `npm run check -- T23` on an unchanged tree prints no WARN |
| K4 | kit session | Locked tests `t24`–`t31` (section 5). Update the existing locked tests that pin the old snapshot shape or protocol version (T02 snapshot keys, T18–T23 `welcome`/`state`/version) and `helpers.js` (`makeLevel` takes `bottom`, `key`, `door`; `assertSane` also checks the `out` list) | every new test file has a rung table and a `--test-name-pattern` per rung |
| K5 | kit session | Ready-made `levels/testbed.json`: one screen with a pit, a high key, a door on a ledge, a plate-lift and two boxes. It is a test rig, **not** the first level. Its own `parseLevel` test (PLAN lesson 9) | it parses, and a recorded 2-character input script finishes it |
| K6 | kit session | Reference build in the scratchpad, **outside the repo**: all locked tests PASS, `stress -- T31` PASS. Then on the real tree: each new task's `--only` run FAILS for the reason its card names | both seen; the reference is thrown away, never committed |
| K7 | kit session | Task cards T24–T31 (format of `T13.md`); PLAYTEST sheets PLAYABLE-7, PLAYABLE-8; PROMPTS; README; PROGRESS rows with `todo`; the gate line "check the Playtest cell of the row before, else stop" in each card after a checkpoint | a fresh model can start T24 from `PROMPTS.md` prompt 1 alone |
| K8 | kit session, **on John's explicit authorization** (2026-12-05) | `npm run seal -- --john`; `npm run check -- T24` PASS; commit `P3 kit: seal`; push. No tags | `npm run doctor` PASS |

**Outcome of batch 0.**

| Item | Result |
|---|---|
| Reference build (in the session scratchpad, never committed) | `npm run check -- T31` PASS, `npm run stress -- T31` PASS |
| Each card alone | staged copies of the reference (T26 without returns, key and finish; T27 without key and finish; …) pass exactly their card's tests; the T23 code fails every new card |
| Every rung command | selects exactly the number of tests its card says |
| Old locked tests changed by the kit | `helpers.js` (P3 level fields, `pitFloor`, `assertSane` checks `out` and the key carrier), `netkit.js`, `t18`, `t21`, `t22` (protocol 2; the instant-R test moved to T31 as hold-R), `t02`, `t19`, `t21` (snapshot keys: P2 keys still exact, P3 keys pinned in T25/T31), `t23` (waits on the player count, a latent race) |
| `testbed` | real-browser screenshot checked; a recorded two-player run finishes it in 667 ticks (locked in T29) |

## 5. Batch 1: cards for the coding pool (P3a)

One card per session, test-first, exactly as P1–P2. "Tier" says which model to send first: **S** = small/fast model is fine, **M** = mid-tier, **L** = send to a strong model first (interplay with carrying, platforms or sockets). Escalate one tier on BLOCKED.

| Card | Title | Files | Locked test | Tier | Checkpoint |
|---|---|---|---|---|---|
| T24 | Check the P3 kit | none (PROGRESS only) | none | S | |
| T25 | Level format v2 and the new world fields | `src/shared/level.js`, `sim.js`, `world.js` | `t25_level2.test.js` | M | |
| T26 | Falling out | `src/shared/` (new `events.js`; `sim.js`) | `t26_falls.test.js` | L | |
| T27 | Coming back | `src/shared/events.js`, `sim.js`, `world.js` | `t27_returns.test.js` | L | |
| T28 | The key | `src/shared/events.js`, `sim.js` | `t28_key.test.js` | M | |
| T29 | The door and finishing | `src/shared/events.js` | `t29_finish.test.js` | S | |
| T30 | Drawing the level | `src/client/render.js` (`public/local.html` is ready-made) | `t30_render_level.test.js` | M | PLAYABLE-7 |
| T31 | The level over LAN | `src/server/`, `src/client/` | `t31_lan_level.test.js`, `t31_soak_level.test.js` | L | PLAYABLE-8 |

Interfaces each card hands on (the card repeats its own row):

| Card | Produces |
|---|---|
| T25 | `parseLevel` accepts `bottom`, `key`, `door`; `createWorld` sets `out: []`, `key`, `finished: false`; `snapshot` has the §5 fields; `sim.js` exports `allCharIds(world)` (written in `world.js`; in play + out, sorted by number) used by every id check |
| T26 | `events.js`: `takeFallen(world)`; `sim.step` calls it in 6b, then `recomputePlates` |
| T27 | `events.js`: `bringBack(world)` in 1b; the spawn placement moves from `sim.js` to `world.js` as `placeAtSpawn(world, id, w, h)` so `addCharacter` and returns share one copy |
| T28 | `events.js`: `updateKey(world)` in 6b; `removeCharacter` drops the key |
| T29 | `events.js`: `updateFinish(world)` in 6b |
| T30 | `render(ctx, level, state, {you})` draws door, key, `Level complete`; the ready-made `local.html` takes the level from `?level=` (default `playground`) |
| T31 | `createGameServer({levelPath})` unchanged; `server.js` reads `LEVEL`; `state` carries the new fields; LAN HUD texts from §17; hold-to-reset (D2) |

Hardening items to put on the cards (from the P2 lessons, `PLAN.md`):

| Card | Hardening |
|---|---|
| every card | commit trailer `Agent: <harness>/<model>`; new world questions go in `world.js` |
| T26, T27 | `npm run stress -- T27`; an extra test where a character falls while carrying a two-high stack and while riding the lift |
| T28 | extra test: two characters touch the key on the same tick from left and right (mirror) |
| T30, T31 | a screenshot from a real browser (Playwright is in cloud sessions) attached to the report: key, door, carried key, `Level complete` readable |
| T31 | four real WebSocket players on `testbed`: a fall and return, a key carrier who disconnects, a finish, a reset; identical states on all four. John's `testbed` findings of 2026-12-06 (box cannot ride the lift; a lone player reaches the ledge by a forgiving jump) are **level-layout** notes for batch 2, not code fixes: a card must not add a rule that patches a layout (Extra Rules Optional, R8) |

## 6. Batch 2: the first level (P3b), after D1

| Step | Who | Action |
|---|---|---|
| L1 | design session (Game Design project) + John | Draw `level1` from the T-Toy sheets. It must pass the G5 check (the second character cannot just walk to the door at the end; count boxes), have at least **two** different ways through, and give the last character a way to the door. One screen, 2–4 characters. **John's brief (2026-12-06):** several platforms and a bit of challenge, worth a first clear try of about 5 minutes; designed for 2–4 but it must work with 2; keep the box, the balcony and the lift; do **not** make "push a box onto the lift plate" a way through; every gap must stay above the reach of a forgiving lone jump (`docs/PLAYTEST.md` PLAYABLE-7, findings 1 and 2) |
| L2 | kit session | `levels/level1.json` (ready-made) and a locked `t32_level1.test.js`: parses; **two** recorded 2-character input scripts that use different methods both finish; a 3- and a 4-character script finish; random play for 10 000 ticks stays sane. Card T32: make `level1` the default for `npm start` and the local page; soak on `level1`; screenshot. Seal |
| L3 | pool | T32 (tier S) |
| L4 | John | **GATE P3 = T-Level** (`DESIGN.md` §7): 3 groups, at least 2 finish within 15 min without method hints, help each other, choose to keep playing. Record each group's method. T-Replay another day |

The G5 check cannot be proved by a test (a test can show a way exists, not that no lone way exists). It is the reviewer's and John's call, written down in the PLAYTEST sheet for T-Level.

## 7. Review Focus (inputs the design implies but does not spell out)

Each line becomes a locked test in the card named.

| # | Situation | Expected | Locked test in |
|---|---|---|---|
| 1 | The key carrier falls, leaves the game, or the level resets | the key is back at its place, with no carrier; never lost, never two keys | T28, T31 |
| 2 | A character's spawn is taken (someone standing there, a box parked there) when it comes back | it appears on top of whatever is there, or at another spawn, or waits a tick; nothing overlaps | T27 |
| 3 | A body falls while others ride it, or while it holds a plate down | riders fall by gravity; the plate releases; the lift goes back; nobody is crushed | T26 |
| 4 | Join, leave or reset while a character is out, or after the finish | ids stay unique; a joiner can take an out character (it returns on its timer); reset clears `out`, `key`, `finished` | T27, T29, T31 |
| 5 | A level with `bottom: open` and a spawn over a pit, or a key inside a wall | `parseLevel` refuses it, naming `spawn` or the key | T25 |

## 8. The multi-model routine (unchanged, with the P2 lessons applied)

| Step | Who | Action |
|---|---|---|
| 1 | John | new session per card, starting in `games/lan-coop` (prompt 1 begins with `cd games/lan-coop`); model per the Tier column |
| 2 | agent | one card, test-first, report in the `AGENTS.md` shape with real check output and the `Agent:` trailer |
| 3 | John | `npm run check -- Txx` yourself; `git diff $KIT -- <locked list>` prints nothing (`KIT` = last seal commit, `docs/REVIEW.md`) |
| 4 | strongest model | prompt 3 review after T27 (physics) and after T31 (LAN): browser screenshot, one PROGRESS claim per task checked against the code, `grep` that `supportOf`/`moveBlocked`/`placeAtSpawn` exist only in `world.js` |
| 5 | John | PLAYABLE-7 (local, testbed), PLAYABLE-8 (two windows, testbed), then batch 2 and GATE P3 |
| 6 | stronger model | prompt 4 on any BLOCKED.md |

## 9. Gates

| Gate | After | Rule | State |
|---|---|---|---|
| P2 | T23 | **PASS** (2026-12-05) | open — findings recorded 2026-12-06, build `08fe447` |
| PLAYABLE-7 | T30 | no T31 before John fills the cell | **filled 2026-12-06** in `docs/PLAYTEST.md` (rules seen working, two `testbed` layout findings). T31 is open and was taken the same day. D8 (no fall wait) came **after** the card was taken — John said to keep building — so T31's pass is against the sealed 2 s rule and D8's amendments to the locked fall tests plus a re-seal come afterwards (§2 D8 row) |
| PLAYABLE-8 | T31 | no T32 before John fills the cell | **filled 2026-12-06** in `docs/PLAYTEST.md`: all six rows from John's own words (two players, "all good"; the fall countdown seen in his own window; a short tap of R does nothing; the key back when a window closes; "Level complete" on both windows; hold-to-reset **fine** at 1 s). The last three came from questions asked in the chat, because he cannot open the file inside the harness. **T32 pool is therefore open**, together with L1 (the level design session + John) |
| P3 | T32 | T-Level GO. **No helper (P4) work before this** | not started |
