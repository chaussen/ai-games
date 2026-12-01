# Rules for coding agents

You are building a small LAN co-op playground, **one task card at a time**. These rules apply to every model and every tool. This file is locked.

## Start of every session

1. Read this file.
2. Read `PROGRESS.md`. Your task is the first one that is not `done`, unless you were told otherwise.
3. If `BLOCKED.md` exists, read it. Do not repeat what it says already failed.
4. Read `tasks/Txx.md` for your task and **only** the `docs/SPEC.md` sections it lists.
5. Run `git status`. If there are uncommitted changes you do not understand, say so before touching them.

Do **one** task per session. Then stop.

## The loop (test first)

| Step | Action | Done when |
|---|---|---|
| 1 | `npm run check -- Txx --only` | You have **seen it fail**. If everything already passes, say so and go to step 4 |
| 2 | Read the first failing test. Make the **smallest** change that makes it pass | That test passes |
| 3 | Repeat step 2. Read the failing test file; it is the exact definition of "correct" | `--only` shows PASS |
| 4 | `npm run check -- Txx` (no `--only`) | PASS: your task **and every earlier task** |
| 5 | Follow the task card's **Hardening** list | Each item done, check still PASS |
| 6 | Update `PROGRESS.md`, commit | See below |

When something fails and you do not know why: **find the cause before changing code.** Reproduce it in a small test in `test/extra/`, print the world state for the failing tick, and form one guess at a time. Do not change several things and hope.

For a failure in a random test, the message names the **seed** and the **tick**. Replay that seed, stop at that tick, and print the objects involved.

## Hard rules

| # | Rule |
|---|---|
| R1 | Never edit, move, delete, skip or copy over anything locked: `test/locked/`, `test/MANIFEST.sha256`, `tools/`, `src/shared/constants.js`, `docs/SPEC.md`, `docs/DESIGN.md`, `docs/TEST-GUIDE.md`, `AGENTS.md`, `CLAUDE.md`, `.claude/`. Do not do it with scripts or shell commands either |
| R2 | Never run `npm run seal`. It is for John only |
| R3 | Never make a test pass by detecting the test: no special cases for test ids, positions, level names, tick numbers or `NODE_TEST` |
| R4 | Edit only the files your task card lists, plus `test/extra/`, `PROGRESS.md` and `BLOCKED.md`. If you truly need another file, say which and why in your report |
| R5 | No new packages. The only one is `ws` |
| R6 | `src/shared/`: integers only; no clocks, randomness, timers, DOM or Node imports |
| R7 | Keep files under 200 lines and functions under about 40. Split instead of growing |
| R8 | Do not add features, options or "improvements" the task card and spec do not ask for. No art, sound, menus, scores or levels |
| R9 | Never say "done", "fixed" or "passing" without pasting the last lines of a real `npm run check -- Txx` run from **after** your final edit |
| R10 | If the spec, a test and the design disagree, or a test looks impossible: stop and write `BLOCKED.md`. Do not work around it |

## Design principles the code must keep

| Principle | In code terms |
|---|---|
| Goal Not Method | The game never checks **how** players do something |
| No Coded Tricks | Only general physics rules. No "stacking mode", "team jump" or "if two players near ledge" |
| Own Keys Own Body | A player's keys move only that player's character |
| Extra Rules Optional | Nothing beyond the rules in `docs/SPEC.md` §6 |

## When to stop and write BLOCKED.md

- The same test still fails after **8** edit-and-run cycles in which the failure did not change in a useful way, or
- making one test pass keeps breaking an earlier one after **5** tries, or
- rule R10 applies.

`BLOCKED.md` must contain: task id; the failing test's name; the last check output (excerpt); each thing you tried and what happened; your best explanation; one question for John. Commit your work to a branch named `wip/Txx` so it is not lost, then return to the previous branch and commit `BLOCKED.md`.

A clear "blocked" report is a good result. A faked pass is the worst result.

## PROGRESS.md and commits

- Update your task's row: status (`done` or `blocked`), and one short note. Do not tick boxes inside task files.
- Commit message: `Txx: <what now works>`. One task may have several commits.
- Never rewrite history. Never commit `node_modules/`.

## Your final report (copy this shape)

```
Task: Txx  Status: done | blocked
Check: <last 5 lines of npm run check -- Txx, pasted>
Changed files: <list>
Own tests added: <list or none>
Spec questions or doubts: <list or none>
For John to try: <only for PLAYABLE tasks: the command and what to look for>
```
