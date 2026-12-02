# Hand-off: the upgrade, phase by phase

Written 2026-11-22 (session 0, docs only). Each later session: read `UPGRADE.md`, the section for your phase here, then
the docs it names. End your session by appending to the **Log** at the bottom (what you did, test counts, patches, what is
next). Rules for this folder: `../../AGENTS.md` (still current, except that One Stroke is obsolete).

## Facts every phase needs

- Folder: `games/tongzhou-forge-2d`. Never import from another game; copy and say where from. Never port 3000 in tests.
- Work on `master` (trunk-based, `CLAUDE.md`). Commit and push only when John asks.
- Knobs live in `sim.js` tables with relaxed/standard/strict profiles; an isle never carries numbers.
- Anything new on a player or stone must survive `snapshot()`/`restore()` (crew phones only restore and draw).
- Looks: ink (default) and greybox are maintained. `cut.js` (One Stroke) is **obsolete: do not edit, do not test** (`OBSOLETE-ONE-STROKE.md`).
  It must still load without crashing, so keep the `world` fields it reads (it ignores new ones); do not remove `world.clouds` until the
  last isles stop listing them; if `cut.js` breaks on a removed field, add the empty field rather than touching `cut.js`.
- `content.js` is generated ("do not edit by hand") from the 3D game's packed content; there is no `tools/pack.mjs` in this folder.
  For the new glyphs, edit `content.js` directly and change its header to say "copied from games/tongzhou-forge, then extended by hand for
  the upgrade (docs/upgrade/ELEMENTS.md)". Do not run another game's pack tool.
- `vendor/strokes.json` is made by `node tools/strokes.mjs --glyphs`; the six new glyphs' stroke data may be copied from
  `games/shenbi/vendor/strokes.json` (copy the `chars` entries; do not import or edit Shenbi). Shenbi is another agent's project.
- Pinyin and meaning accompany every Chinese character on screen; new text means rerunning `tools/font.py`.
- Baselines to record on first run: sim-test check count, wins count, screen-test screens. (Measured by the author of this doc
  before changes: 23 isles, 7 cell types, 6 isles with clouds, the longest cliff column 9.)

## Phase 1: the rules (rules agent) — **DONE 2026-11-25, see the Log (Session 1) and `RULES-SPEC.md` §11**

**Read first:** `RULES-SPEC.md` (all), `PLAYTEST-FINDINGS.md` §3, `sim.js` (`stepWalls`, `stepGems`, stones, `snapshot`/`restore`, `QI`, `BODY`),
`rules.js`, `routes.mjs`, `bot.mjs`, `sim-test.mjs`, `TEST-SPEC.md` §1-4.

**Order of work (each step keeps all existing tests green before the next):**
1. Add the new knob tables with all three profiles (`REACT`, `VERB`, `BEAR`, `HINT`, `LIFT`, `GUST`, `CRACK`, `STEAM`, `ROOT`, `SOCKET`, `CLIFF`). Knob test.
2. `content.js` + `rules.js`: `bear`, `build`, reaction and counter tables (data only). Table tests.
3. R4 bearing: support level and slide; `BEAR.inert='solid'` keeps the old behaviour. T3.3.
4. R1/R2/R3: deliveries and reactions replacing the passive branch of `stepWalls`; spent stones; counters; events; snapshot fields. T1.x, T2.x, T3.1-3.2, 3.8.
   Land this behind `REACT.mode: 'new'|'legacy'` (default `new` after the patched isles pass) so a regression can be bisected.
5. R5: cell `C`; no wall refill; sockets; builds with templates; `HURTS`/solid for new cells. T3.4.
6. R6: remove clouds from `stepGems`; 云 lift; 风 gust and `V`. T3.5, 3.6.
7. Patch the existing 23 isles minimally so every route wins again; log each patch in the Log (isle, what changed, why).
   Known passive-carry users to find with T1.1: every isle with T/F/S walls (3 Sun and Moon, 7 Rest, 8 Early Light, 10 Red Earth, 11 Good, 13 Partner, 14 Bathe, 15 Water the Tree, 17 Stove, 18 Blaze, 21 Burn, 22 Drench, 23 Flourish) and the goal-glyph cases (好 沐 灶).
   Cloud users to replace by 云 stones or short builds: 3, 4, 6, 16, 20, 23.
8. Rewrite `routes.mjs` for the new verbs; add the bot verbs in `TEST-SPEC.md` §4.
9. Update `README.md` (controls: the verb button; the rules), `CONJURE.md` (writing a tool, never the goal), `CO-OP.md` (new state in the wire).

**Done:** `TEST-SPEC.md` §9 row 1. **Pitfalls:** the passive trigger is also how some isles' goal glyph clears the last wall (好 沐 灶): decide the patch, do not leave the isle unwinnable;
`restore()` must not resurrect reactions; `cellsV` must bump on every grid change or phones will not refetch rows; do not make `BEAR.inert` depend on the profile.

## Phase 2: elements and art (art/element agent)

**Read first:** `ELEMENTS.md`, `RULES-SPEC.md` §5-7 and §9 (the frozen contracts), `ART-DIRECTION.md` (ink look), `CARRIED-THINGS.md`,
`things.js`, `ink.js`, the greybox in `app.js`, `TEST-SPEC.md` §6-7.
**Work:** cell drawings (`C R D M L W V w e`), socket marks and hint glow, the telegraph per event (`ELEMENTS.md` §6), the contextual verb on the GRAB
button (`app.js`), message lines, six stone drawings, sounds, strokes + font, `content.js` six glyphs and the 雨 recipe, writing-pad coverage.
Stay inside the ink performance budget (no per-frame large gradients; bake bands via `layer`/`vband`). Keep Chinese out of `ink.js` comments unless the character is in the font subset.
Do not touch `cut.js`. Greybox gets simple coloured shapes plus the same events.
**Done:** `TEST-SPEC.md` §9 row 2; screenshots read and described in the Log.
**Can start** once `RULES-SPEC.md` §9 contracts are implemented as stubs (events firing, cells accepted); art can be built against the stub sim.

## Phase 3: level design (level agent)

**Read first:** `LEVEL-BRIEF.md` (self-contained), `ELEMENTS.md`, `PLAYTEST-FINDINGS.md` §1-2. Do not edit sim or rules.
**Work:** `isles.v2.js`, `ISLE-NOTES.md`, per `LEVEL-BRIEF.md` §8. A second agent (or the rules agent) then encodes the notes' routes in `routes.mjs`,
runs validators (`TEST-SPEC.md` §5), swaps `isles.v2.js` into `isles.js`, and runs S7.8 and S7.10.
**Done:** `TEST-SPEC.md` §9 row 3. **Ask John** when two isles cannot be told apart or the ramp needs a change; do not alter goals or recipes.

## Phase 4: playtest and tuning (John and an agent)

Fresh phone playtest with `board-2d` (see `../../../board/README.md`), checklist `TEST-SPEC.md` §8. Triage into: tuning (a knob), level (an isle), rule (a spec change, write it into `RULES-SPEC.md` first), art.
Only after this does forging together (`../CO-OP.md` §6) come back onto the table, and only with Claude Design's answer.

## Decisions pending (small; propose, then ask John if it matters)

- `BEAR.inert: 'slide'` vs a gentler "cannot stand: the stone tips". Start with slide, A/B with `solid` in playtest.
- `D` gate and `M` iron bars: keep both? The level agent may drop `M` if unused (`ELEMENTS.md` §7).
- Whether 山 is writable on isles before 17.
- Do `W` currents push the player?
- Whether to keep the first isles' tips short because the hint glow carries the teaching.

## Risks

| Risk | Mitigation |
|---|---|
| Re-laid isles are harder or longer than players like | `REACT.dur`, `HINT`, profiles; keep isles 1-6 gentle; playtest |
| New glyphs hurt recogniser accuracy | `TEST-SPEC.md` §6 confusion check; drop or redraw a glyph |
| Crew desync from new state | Extend the snapshot group first; crew tests for every new field |
| The spec turns out wrong at some edge | Change `RULES-SPEC.md` first, then the code; log the change |
| Scope creep into co-op forging | Out of scope until phase 4 |

## Log (append; newest last)

```
### Session N (date, who)
Phase:
Did:
Tests (counts before -> after):
Patches to old isles:
Screenshots read:
Decisions made (and by whom):
Next:
```

### Session 0 (2026-11-22, Claude)
Phase 0. Wrote `docs/upgrade/*` after John's playtest. No code changed. Measured the baseline from `isles.js` and read `sim.js`.
Next: phase 1 (rules agent) and, in parallel after the contracts exist, phase 2.

### Session 1 (2026-11-25, Claude)
Phase: 1 (the rules), all nine steps. John said "continue with the next stage" after the docs-only session.
Did: knobs (12 new groups, three profiles each); `content.js` fields `bear build h` + six glyphs + recipe 雨 (strokes for the six copied from `games/shenbi/vendor/strokes.json`, unchanged;
the file's notice says so); `rules.js` tables (`REACTIONS`, `COUNTERS`, `VERBS`, `WALL_OF`); `sim.js`: R4 bearing + slide, R1 deliveries (throw landing or hit, set, verb) with the contextual verb on GRAB,
R2 timed reactions with `react.*` events, R3 spent stones and counters, R5 cells `C R D M L W V w e`, sockets, builds (trunk, ramp, peak), hints, R6 云 lift, 风 gust and vents, clouds retired; snapshot/restore for all of it;
`app.js`: the verb label on GRAB and one plain line for each new event (no art: phase 2); `bot.mjs`: `S.verb(key)`; `routes.mjs`: every route rewritten to deliver (no `cloudSteer`);
`upgrade-test.mjs`: the new rule checks (also run from `sim-test.mjs`); `write-isle-check.py`: pours with a real tap on GRAB; README, RULES-SPEC §11, this log.
Tests (before -> after): sim-test 457 checks -> **747** (includes 213 from `upgrade-test.mjs`; run `node upgrade-test.mjs` alone for those); scripted wins 46 -> 46 (two per isle, all with `BEAR.inert='slide'` and again with `'solid'`);
write-test 7 -> 7 (new glyphs read first on every synthetic copy); smoke 37 -> 37; crew-test 37 -> 37; crew-check, write-isle: pass. screen-test (ink, greybox): see below.
Patches to old isles (minimal, all in `isles.js`; phase 3 replaces them):
  - every isle: `clouds: []` (R6). Isles 3 (sun-and-moon), 20 (crowd), 23 (flourish): nothing else needed; 3's route A now throws 日 down the far side of the tower and throws 火 at the thorns from the top (the clouds used to help the climb back up).
  - 4 dawn: the dusk-only glow-gem moved from [23.8, 12] to [23.8, 5.3] (a jump and a leap reach it); route B no longer steers by clouds.
  - 6 friends and 16 leaf: a 云 stone added at x 18.5 (`stones`) and the tip says to set it against the pillar and stand on it; both routes ride the lift (set 云 against the pillar, stand on it, step onto the top).
  - tips of isles 3, 6, 7, 16 now say how to act (no new Chinese characters in tips: the font subset does not have 泼 点 照 砍 yet).
  - No other map or stone changes. Routes of 7, 8, 10, 11, 13, 14, 15, 17, 18, 21, 22, 23 now deliver (verb or throw); the goal stone clears its wall unspent on 11, 14, 17, 18, 21, 22, 23 (rule in RULES-SPEC §11).
Screenshots read: see below.
Decisions made (by Claude, small; all in RULES-SPEC §11): trunk is a diagonal stair of ledges (the spec's zigzag trunk could not be climbed: ledges above ledges bump your head, a ledge at row 1 over the way in blocks it);
peak is a rock stair; `GUST.up` replaces gravity; a throw that hits rock is delivered; the goal stone is never spent; counters fire on any delivery; 风 stays lying after its column. Pending decisions in this file are unchanged.
Not built: two-player boulder push; `L.sockets`, `L.answers`; river-fall deliveries; everything art and sound (phase 2).
Next: phase 2 (art/elements: needs `RULES-SPEC.md` §9 and §11) can start now; phase 3 (level agent) can start from `LEVEL-BRIEF.md` once phase 2 has at least the greybox drawing of the new cells (the level agent needs to see them), and needs the validators V5.x written (they are not: that is the first job of whoever starts phase 3).

### Session 1b (2026-11-26, Claude): two fixes from John's playtest, before phase 2
1. GRAB and JUMP were gone on a laptop: `#pad` was `display:none` unless the page was in touch mode (by the old design, a laptop used keys), so only WRITE showed. Now GRAB, JUMP and WRITE show everywhere (clickable with a mouse); only the floating stick stays touch-only. `style.css`.
2. The isle locked what you could write (`World.writable()` = the isle's list or its lying stones). Now any known character (41, never the goal) on any isle, the isle's own first; knob `CONJURE.open`. `sim.js`, `sim-test.mjs`, CONJURE.md CJ2-03.
Also: the brush font subset was missing 泼 点 照 砍 (smoke had been failing on it despite the line above); re-subset with `tools/font.py` (280 characters), smoke 37/37.
Tests: sim-test 800, write-test 7, smoke 37, crew-test 37; a real-browser check wrote 火 by hand on One Tree (which lists only 木) on a laptop and a phone: read first, stone in hand.

### Session 1c (2026-11-26, Claude): the level-design delegation kit (`levels/`)
John: the isles are repetitive and boring; delegate level design to weaker models. Built, no game code changed:
`levels/cards/NN-<id>.md` (23 task cards with the variety designed in: spawn side, size, texture, signature moment, beat order; matrix in `tools/make-level-cards.mjs`, data in `levels/cards.json`),
`levels/reference/` (CHEATSHEET, RUBRIC, 27 terrain modules in `modules.txt` -> PATTERNS.md, a passing example isle), `levels/drafts/` (TEMPLATE, NOTES-TEMPLATE; the authors' output goes here),
`levels/prompts/` (AUTHOR, FIX, REVIEW, INTEGRATE, and 23 ready-to-paste `author/NN-id.txt`), `tools/check-level.mjs` (shape, sizes, flat ground, cliffs need answers, gaps need a spanning stone, obstacle repeats, terrain walk
from spawn to pavilion with every obstacle assumed answered, a second level where the card wants one, difference from the old isle and between drafts), `tools/assemble-modules.mjs`, `tools/assemble-levels.mjs` (-> `isles.v2.js`), `levels-test.mjs` (327 checks).
Limits: the checker proves terrain and repetition, not that stones solve obstacles or that an isle is fun; a dry run (isle 4 from three modules) passed with little editing and was still the old template, so the reviewer rubric (`RUBRIC.md`) and the INTEGRATE pass are the real gate.
Design consequence of free writing (2026-11-26): the player can write any character on any isle (`CONJURE.open`), so every card and the rubric treat "find the stone" as no puzzle; the puzzle is meaning, order and ink.
Phase 3 validators V5.x: partly covered by `check-level.mjs`; the route-based ones (V5.2, V5.4, V5.7, V5.9) are still the INTEGRATE step's job.

