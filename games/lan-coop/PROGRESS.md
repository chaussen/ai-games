# Progress

Status values: `todo`, `done`, `blocked`. Only John fills the **Playtest** column.

| Task | Title | Status | Notes | Playtest (John) |
|---|---|---|---|---|
| T00 | Check the kit and start git | done | doctor PASS; kit committed in the ai-games repo, tag `kit`; saw T01 fail as expected | |
| T01 | Rectangle helpers | done | geom.js: overlaps/overlapX/overlapY/isOnTopOf/isDirectlyAhead; symmetry hardening in test/extra | |
| T02 | Level loading and world creation | done | level.js validates SPEC §4; sim.js createWorld/addCharacter/removeCharacter/resetWorld/snapshot, grounded+pressed computed at creation; hardening in test/extra | |
| T03 | Gravity and landing | done | motion.js: vy gravity+clamp, single-unit move, blocked-move + supportBelow helpers; edges as fixed; grounded recomputed each tick. Thin-ledge hardening in test/extra | |
| T04 | Walking and walls | done | walk.js: WALK_SPEED rounds of 1 unit in id order, direction from inputs (only true counts, both/neither=stand), fixed-only blocking via moveBlockedFixed; edges as walls; no step-up. stress FUZZ_SEEDS=200 PASS | |
| T05 | Jumping | done | jump.js: new press while grounded sets vy=-JUMP_SPEED after gravity, before move; jumpWasDown remembered each tick. motion split into beginVertical(grow)+moveInOrder(|vy| single units). hardening tap-jump in test/extra | |
| T06 | Input latch, stepper, keyboard | done | input.js latch(held+ever), stepper.js accumulator(clamp/drop), keyboard.js held-code set + one latch per name. hardening 10k random events model-match in test/extra | |
| T07 | Drawing and the local test page | done | render.js §8 order+scale+colours+YOU mark; local-app.js frame loop (first frame starts clock, take() only inside ticks), listeners/reset/stop. hardening focus-loss in test/extra | PLAYABLE-1: reached — open npm run serve, http://localhost:8000/local.html |
| T08 | Characters and boxes are solid | done | walk.js now uses full moveBlocked (bodies block walking too); vertical already lowest-first via fallOrder; supportBelow counts bodies as ground. fixes mid-air/walk overlap from PLAYABLE-1. stress FUZZ_SEEDS=200 PASS | |
| T09 | Carrying riders | done | carry.js: supportOf(largest overlapX, fixed-first tie), carryMove moves rider-chain front-first (blocked rider stays w/ its riders); walk.js walker step now carries. fixes mid-air stickiness. hardening five-high column + stress FUZZ_SEEDS=200 PASS | |
| T10 | Lifting with your head | done | motion.js riseWithChain (liftChain from carry.js; check all members first, if any blocked by fixed move none, rising body vy=0); descent keeps contact via touching-not-overlapping. hardening stress FUZZ_SEEDS=200 PASS | PLAYABLE-2: reached — jump lifts stacks/boxes on your head; open npm run serve |
| T11 | Push one light thing | done | push.js: pushGroup returns the movers (walker + one light thing directly ahead = weight-1 box or not-walking character) only if that thing has nothing directly ahead, else null; walk.js moves the set front-first via carryMove and marks members as moved for the round. Hardening: box shuttled between two walls 20x in test/extra/push.test.js; stress PASS | |
| T12 | Push strength adds up | done | push.js group = Ahead + Helpers to a fixpoint (any fixed thing ahead of any member blocks all); strength = members walking d x CHAR_PUSH vs load (box weight, IDLE_CHAR_LOAD, OPPOSING_CHAR_LOAD), move with member ids ignored else nobody; carryMove takes notRiders ids so a walking rider that joins as a member moves once. hardening test/extra/push_table.test.js = 44 subtests, one per SPEC 6.5 table row x both directions x ids reversed; stress PASS | PLAYABLE-3: |
| T13 | Floor plates | done | plates.js: `pressed` = any character or box overlaps (touching edges false); computed at creation, step 2 and end of tick; plates never block. hardening snapshot-per-tick in test/extra | |
| T14 | Moving platforms | done | platforms.js: target `to` if any linked plate pressed else `from`; up to `speed` single units per tick, level order; stops before overlapping a solid, another platform or any body (riders come T15). stress PASS | |
| T15 | Platforms carry riders | done | platforms.js: up lifts the whole chain all-or-nothing (fixed stops it), down moves riders bottom-first, sideways carries riders front-first from the support tree; a blocked rider stays while the platform continues; never overlaps a body. PLAYABLE-4 ready. stress PASS + two-platform/three-character extra test | |
| T16 | Jump forgiveness | done | jump.js: new press sets buffer=JUMP_BUFFER_TICKS (else counts down), grounded sets coyote=COYOTE_TICKS (else counts down); jump when buffer>0 and (grounded or coyote>0), then both cleared. T05 file re-run alone: PASS | |
| T17 | Playground stress and feel | done | tests passed on first run (no level edit); carry.js now decides supports once before moving (§6.6). stress PASS; every src file <200 lines; no console.log (only the intentional T21 server stub). PLAYABLE-5 / GATE P1 waiting on John | |
| T18 | Message checking | done | protocol.js parseClientMessage: rejects non-string and raw.length > MAX_MESSAGE_CHARS **before** JSON.parse; try/catch so bad text is null; plain object only (not null/array); `t` compared with exact strings only (never used as a key, so `__proto__`/`constructor`/`toString` match nothing); per-kind types — `v` Number.isInteger, `id` Number.isFinite (1e999 rejected), input fields `=== true`/`=== false`; result is a fresh literal holding only the listed fields, never throws. hardening test/extra/protocol.test.js = 20000 piece-stitched strings (no throw, no unknown kind, no leaked field, accepted form re-parses to itself) | |
| T19 | Players and characters | todo | | |
| T20 | Static files and LAN addresses | todo | | |
| T21 | The host server and npm start | todo | | |
| T22 | The LAN player page | todo | | PLAYABLE-6: |
| T23 | Four-player soak and LAN readiness | todo | | **GATE P2 (T-LAN, T-Toy)**: |
