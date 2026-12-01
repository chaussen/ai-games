# LAN co-op playground: handoff kit (stages P1 and P2)

This is a **starting kit, not a game**. The code files are empty. The tests, rules and task cards let a coding agent build the game in 23 small steps.

## Setup (once)

1. Install **Node 20.11 or newer** and **git**.
2. Unzip. Open a terminal in the `lan-coop` folder.
3. `npm install`, then `npm run doctor`.
4. Do **T00** yourself or give it to the coder. It saves the untouched kit with the git tag `kit`.

## Your routine for each task

| Step | You do |
|---|---|
| 1 | Start a **new** coder session in the `lan-coop` folder |
| 2 | Paste prompt 1 from `docs/PROMPTS.md` with the task number |
| 3 | When it reports, run `npm run check -- Txx` **yourself** |
| 4 | Run the `git diff kit -- …` line from `docs/REVIEW.md`. It must print nothing |
| 5 | Spare cycles: new session, prompt 2 (hardening) |
| 6 | PLAYABLE tasks: new session with your strongest model, prompt 3 (review); then play it (`docs/PLAYTEST.md`) |
| 7 | `BLOCKED.md` appears: prompt 4 with a stronger model, or send it to Claude |

## Playable points

| After | You get |
|---|---|
| T07 | walk and jump on one computer |
| T10 | standing on, carrying and lifting each other |
| T12 | pushing, heavy box needs two |
| T15 | plate and lift |
| T17 | **Gate P1:** you approve the feel |
| T22 | two browser windows through the host |
| T23 | **Gate P2:** four computers; T-LAN and T-Toy |

## Using Claude Code or another harness

| Harness | Notes |
|---|---|
| Claude Code | `CLAUDE.md` loads `AGENTS.md`. `.claude/settings.json` blocks its file-editing tools from locked files |
| Others | Check whether it reads `AGENTS.md` by itself; prompt 1 tells it to either way. The Claude Code blocks do **not** apply |

**The blocks are not airtight.** An agent that runs scripts can still change files. `npm run check` compares file fingerprints, and `git diff kit` compares with your untouched copy. Your own run of both is the check that counts.

## Commands

| Command | Does |
|---|---|
| `npm run doctor` | is this computer ready? |
| `npm run check -- T05` | the proof for a task |
| `npm run stress -- T12` | heavy random testing (several minutes) |
| `npm run serve` | local one-computer page, http://localhost:8000/ |
| `npm start` | LAN host (works after T21; the player page after T22) |
| `npm run seal -- --john` | **only you**, after you deliberately change a locked file |

## What is where

| Path | What |
|---|---|
| `AGENTS.md` | coder rules |
| `docs/PLAN.md` | the task list and gates |
| `docs/SPEC.md` | the engineering contract |
| `docs/DESIGN.md` | your approved design |
| `docs/PROMPTS.md`, `REVIEW.md`, `PLAYTEST.md`, `TEST-GUIDE.md` | prompts, review, your playtest sheets, test help |
| `tasks/` | one card per task |
| `test/locked/` | tests the coder may not change |
