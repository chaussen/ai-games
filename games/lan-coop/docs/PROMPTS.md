# Prompts to paste

Use a **new session** for each. Replace `Txx`.

Every prompt starts with `cd games/lan-coop`. **Which model:** the Tier column in `docs/PLAN-P3.md` §5 says which size of model to send first for T24–T31; escalate one tier after a BLOCKED (cloud sessions and repo-root sessions start one level up, where this folder's `CLAUDE.md` and `.claude/settings.json` do not apply). Every commit ends with a trailer line `Agent: <harness>/<model>`.

## 1. Build one task

```
cd games/lan-coop. Read AGENTS.md, then PROGRESS.md, then tasks/Txx.md and only the docs/SPEC.md sections it lists.
If PROGRESS.md says STOP, or the Playtest cell of the last PLAYABLE/GATE row before Txx is empty, stop and say so.
Since the P3 kit, the "changed but not part of Txx" WARN is accurate: explain every file it lists, or undo the change.
Shared world questions (blocked, support, lift chain, walk direction, spawn placement, allCharIds) live once in
src/shared/world.js: import, never copy. Level events (falls, returns, key, finish) live in src/shared/events.js.
Every commit ends with a trailer line: Agent: <harness>/<model>.
Do task Txx and nothing else. Work test-first: run the rung commands one at a time.
You are finished only when `npm run check -- Txx` prints RESULT: PASS Txx after your last edit,
the Hardening list is done, PROGRESS.md is updated and the work is committed.
Reply using the report shape in AGENTS.md and paste the real check output.
If you hit a stop condition in AGENTS.md, write BLOCKED.md instead. A clear blocked report is a good result.
```

For tools that do not read `AGENTS.md` or `CLAUDE.md` by themselves, the first line of this prompt covers it.

## 2. Extra hardening (when you have spare cycles)

```
Task Txx is passing. Read AGENTS.md, tasks/Txx.md and its SPEC sections.
Your job is to find bugs the locked tests miss. Do up to 5 rounds. Each round:
1. Pick one rule in the SPEC sections. Invent a situation where it meets another rule
   (a stack on a moving platform near a wall, two groups pushing into each other, join while jumping...).
2. Write the expected result from the SPEC text BEFORE running it, as a test in test/extra/.
3. Run it. If it fails, decide whether your test or the code disagrees with the SPEC. Fix the code, not the SPEC.
4. Run `npm run check -- Txx`.
Report each round: situation, expectation, result. Do not add features. Finding nothing is a valid result.
```

## 3. Fresh reviewer (after every PLAYABLE task; use your strongest available model)

```
cd games/lan-coop. You are reviewing, not building. Do not edit files under src/.
Read AGENTS.md, docs/REVIEW.md and follow it for all work since the last reviewed task, up to Txx.
Also: run the page in a real browser if you can (Playwright) and look at a screenshot; check one PROGRESS hardening claim per task against the code.
Give findings ranked: must fix / should fix / note. For each: file, what input or situation goes wrong, and the SPEC line.
```

## 4. Unblock (use a stronger model)

```
Read AGENTS.md and BLOCKED.md. Read the task card and SPEC sections it names. The code for the failed attempt is on branch wip/Txx.
First explain the root cause in plain words, with a small reproduction in test/extra/. Do not edit src/ until the reproduction fails for the reason you named.
Then fix it, run `npm run check -- Txx`, and delete BLOCKED.md.
If the locked test or the SPEC is really wrong, say exactly what and why, and stop for John.
```

## 5. Bug found in a playtest

```
Read AGENTS.md. John saw this while playing (build: after task Txx):
<what he did, what happened, what he expected>
1. Find which SPEC rule covers it. If none does, or the SPEC says the observed behaviour is correct, STOP and tell John: it is a design question.
2. Otherwise write a failing test in test/extra/ that reproduces it. Show it fail.
3. Fix the cause. Run `npm run check -- Txx`. Commit "fix: <behaviour>".
```
