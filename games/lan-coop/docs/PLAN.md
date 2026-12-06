# LAN Co-op Playground (P1–P2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. If your tool has no such skills, follow `AGENTS.md`; it is complete on its own. **`AGENTS.md` wins over any skill:** one task per session, and progress goes in `PROGRESS.md`.

**Goal:** A physics playground that 2–4 people play in their browsers over a LAN, built to answer two questions: does it hold up over LAN (T-LAN), and is the physics fun with no goal (T-Toy)?

**Architecture:** A pure integer simulation in `src/shared/` is the only game. A Node host runs it at 60 ticks per second; browser pages send key states and draw what the host sends. A local test page runs the same simulation on one computer.

**Tech Stack:** Node 20.11+, ES modules, `node:test`, package `ws` (only dependency), 2D canvas, no build step, no physics library.

**Spec:** `docs/SPEC.md` (engineering contract) and `docs/DESIGN.md` (approved design). Read both through the task card.

## Global Constraints

| Constraint | Value |
|---|---|
| Node | 20.11 or newer |
| Dependencies | `ws` only; no dev dependencies |
| Units | integers only; 100 = one character; 60 ticks per second |
| Constants | only from `src/shared/constants.js` (locked) |
| `src/shared/` | no clocks, randomness, timers, DOM or Node imports |
| Controls | left, right, jump; R resets |
| Characters | identical; level minimum 2, maximum 4; no group jump; no switching |
| Design | no coded tricks; stacking is never required; no art, sound, menus, scores |
| Size | files under 200 lines |
| Out of scope | key, door, pits, falls, level goal (P3); computer helper (P4); rope and no-touch rules |

## Review Focus

| # | Input or failure the design implies but does not spell out | Expected behaviour | Locked tests in |
|---|---|---|---|
| 1 | A jump tap that starts and ends between two host ticks or frames | the jump happens | T06, T07, T19, T21, T22 |
| 2 | Window loses focus, tab hidden, or player disconnects with a key held | no character keeps walking | T07, T19, T22 |
| 3 | 144 Hz screen, or a multi-second freeze | same speed; no catch-up burst | T06, T07, T21 |
| 4 | Broken, oversized, binary or hostile message; path attack | host keeps running; nothing private served | T18, T20, T21 |
| 5 | Leave, join or fifth player while stacked or riding | natural fall; no overlap or crash | T02, T17, T19, T23 |

Not testable here (John, T-LAN): guest or school Wi-Fi isolation, firewall prompt, real network delay.

## File structure

| File | Job | Task |
|---|---|---|
| `src/shared/constants.js` | tunable numbers (locked) | given |
| `src/shared/geom.js` | rectangle questions | T01 |
| `src/shared/level.js` | check and load levels | T02 |
| `src/shared/sim.js` | public door to the physics; tick order | T02–T16 |
| `src/shared/world.js` | **the one copy** of: bodies list, fixed things, `moveBlocked`, `supportOf`, `supportMap`, `liftChain`, `walkDir`. Never copy these into another file; import them | T03– (gathered here at the P2 review) |
| `src/shared/motion.js` | gravity, fall order, vertical motion, lifting | T03, T10 |
| `src/shared/jump.js` | jump, buffer, coyote | T05, T16 |
| `src/shared/walk.js`, `push.js`, `carry.js` | walking rounds, push group, riders | T04, T08–T12 |
| `src/shared/plates.js`, `platforms.js` | plates and platforms | T13–T15 |
| `src/shared/input.js`, `stepper.js` | tap-safe input; fixed tick rate | T06 |
| `src/client/keyboard.js`, `render.js`, `local-app.js` | local page | T06, T07 |
| `src/server/protocol.js`, `session.js`, `static.js`, `lan-urls.js` | host logic without sockets | T18–T20 |
| `src/server/game-server.js`, `server.js` | sockets, clock, `npm start` | T21 |
| `src/client/net.js`, `lan-app.js` | player page | T22 |
| `public/*.html`, `levels/playground.json` | ready-made | given |

## Tasks (do in order)

| Card | Title | John checks |
|---|---|---|
| [T00](../tasks/T00.md) | Check the kit and start git |  |
| [T01](../tasks/T01.md) | Rectangle helpers |  |
| [T02](../tasks/T02.md) | Level loading and world creation |  |
| [T03](../tasks/T03.md) | Gravity and landing |  |
| [T04](../tasks/T04.md) | Walking and walls |  |
| [T05](../tasks/T05.md) | Jumping |  |
| [T06](../tasks/T06.md) | Input latch, stepper, keyboard |  |
| [T07](../tasks/T07.md) | Drawing and the local test page | PLAYABLE-1 |
| [T08](../tasks/T08.md) | Characters and boxes are solid |  |
| [T09](../tasks/T09.md) | Carrying riders |  |
| [T10](../tasks/T10.md) | Lifting with your head | PLAYABLE-2 |
| [T11](../tasks/T11.md) | Push one light thing |  |
| [T12](../tasks/T12.md) | Push strength adds up | PLAYABLE-3 |
| [T13](../tasks/T13.md) | Floor plates |  |
| [T14](../tasks/T14.md) | Moving platforms |  |
| [T15](../tasks/T15.md) | Platforms carry riders | PLAYABLE-4 |
| [T16](../tasks/T16.md) | Jump forgiveness |  |
| [T17](../tasks/T17.md) | Playground stress and feel | PLAYABLE-5 (GATE P1) |
| [T18](../tasks/T18.md) | Message checking |  |
| [T19](../tasks/T19.md) | Players and characters |  |
| [T20](../tasks/T20.md) | Static files and LAN addresses |  |
| [T21](../tasks/T21.md) | The host server and npm start |  |
| [T22](../tasks/T22.md) | The LAN player page | PLAYABLE-6 |
| [T23](../tasks/T23.md) | Four-player soak and LAN readiness | GATE P2 (T-LAN, T-Toy) |

## Gates

| Gate | After | Rule |
|---|---|---|
| P1 | T17 | John approves the feel. **No T18 before this** |
| P2 | T23 | T-LAN and T-Toy both GO (`docs/PLAYTEST.md`). **No level or helper work before this** |

**P3a (T24–T31) is planned in `docs/PLAN-P3.md`; its cards are in `tasks/`.**

## Lessons for writing the P3 kit (from the GATE P2 review, `docs/REVIEW-P2.md`)

Build these in when the P3 task cards are written. The P2 kit had each of these problems, and nothing caught them.

| # | Put into the P3 kit | Why |
|---|---|---|
| 1 | `tools/check.mjs`: strip `git rev-parse --show-prefix` from `git status` paths and limit status to `-- .` (patch in REVIEW-P2 #9) | In this monorepo the changed-files WARN fired on every task, so agents learned to ignore it |
| 2 | Push the kit tag to GitHub as `lan-coop-p3-kit` from John's own machine, right after sealing | `kit` was only local, and cloud sessions cannot push tags, so nobody else could run the locked-file `git diff` |
| 3 | First line of every prompt: `cd games/lan-coop` | `.claude/settings.json` and the nested `CLAUDE.md` apply only to a session started in this folder |
| 4 | PLAYABLE cards: the hardening list includes "screenshot from a real browser (Playwright is installed in cloud sessions), attached to the report" | Fake-canvas tests passed while the weight label was invisible and YOU had the wrong colour |
| 5 | Every gate row: the next card says "check the gate's Playtest cell is filled, else stop" | T18 was committed while P1 still said "waiting on John" |
| 6 | Commit trailer `Agent: <harness>/<model>` | Two git identities said nothing about which model built what |
| 7 | New world questions go in `world.js`; a card that needs a helper says "import from world.js" | Duplicated helpers drifted silently until the review merged them |
| 8 | A reviewer spot-checks one hardening claim per task against the code | The T17 note claimed something the code didn't do |
| 9 | `levels/*.json` written by hand get a `parseLevel` test in the same task | P3 is the first stage with authored levels; P2's validation had gaps |

## Later stages (not part of this handoff)

| Stage | Content | Needs |
|---|---|---|
| P3 | first level: key, door, falls, reset. **Plan: `docs/PLAN-P3.md`** | P2 gates (PASS 2026-12-05); layout designed from what T-Toy players did — **D1 delivered 2026-12-06**, brief in `PLAN-P3.md` §6 L1 |
| P4 | computer helper (`bot.js`) | T-Level GO; habits revised from observed helping — the T-Toy record of 2026-12-06 showed **one** shared push and no other helping, so T-Level must observe it again |
