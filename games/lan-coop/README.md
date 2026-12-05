# LAN co-op playground (stages P1 and P2)

A goal-free physics playground that 2–4 people play together in their browsers over a home or school LAN: walk, jump, stand on each other, push boxes (the heavy one needs two), and ride a lift that a floor plate raises. It exists to answer two questions before any level is built: does it hold up over a LAN (T-LAN), and is the physics fun with no goal (T-Toy)?

**Status (2026-12-05):** T00–T23 built, all locked tests and stress pass. GATE P1 and GATE P2 passed (review: `docs/REVIEW-P2.md`). **The P3a kit is sealed:** cards T24–T31 add a key, a door, falls and returns, played on the ready-made test level `levels/testbed.json` (plan: `docs/PLAN-P3.md`). Next card: T24.

It was built as a handoff kit: tests, rules and task cards that let coding agents build the game in 23 small steps (see "Your routine" below).

## Play it

| | |
|---|---|
| Host (one computer) | `npm install` once, then `npm start` (with any `PORT`/`LEVEL`). It prints the join address and, in a terminal, a QR code. The host's own page, http://localhost:3000/, shows the same address and QR code in a corner panel ("Hide" closes it) |
| Players | scan the QR code with a phone or tablet, or type the address shown (e.g. `192.168.1.23:3000`) into a browser on the same network. Up to 4; a 5th sees "Game is full" |
| One computer, two players, no network | `npm run serve`, open http://localhost:8000/local.html |
| Different port | `PORT=3100 npm start` (`PORT=0` picks any free port) |
| Another level (after T31) | `LEVEL=testbed npm start`; local page: `http://localhost:8000/local.html?level=testbed` (after T30) |

**Controls.** LAN page: move A/D or ←/→, jump W, ↑ or Space, **R resets the playground for everyone**. Local page: player 1 A/D/W, player 2 ←/→/↑, R resets.

**Home-network caveats.** The host computer's firewall may ask about Node the first time: allow it on **private** networks only. Guest, school and some mesh Wi-Fi networks stop devices from seeing each other ("client isolation"); if the address does not load on another computer, try a home network or a phone hotspot. The host prints every IPv4 address it has, the likely Wi-Fi or cable one first, and the QR code is for that one. If it does not load, the panel on the host page lists the other addresses under "Not working? Try": click one to switch the QR code. Phones and tablets can join by QR, but the game needs a keyboard to play. The server serves only the game pages, the shared/client scripts and the level file.

## Setup (once)

1. Install **Node 20.11 or newer** and **git**.
2. Unzip. Open a terminal in the `lan-coop` folder.
3. `npm install`, then `npm run doctor`.
4. Do **T00** yourself or give it to the coder. It saves the untouched kit with the git tag `kit`. In this repo the untouched kit is commit `ab4db2f`, to be pushed as tag **`lan-coop-kit`** (`git tag lan-coop-kit ab4db2f && git push origin lan-coop-kit`). A local `kit` tag is not on GitHub, so other clones and cloud sessions use `lan-coop-kit`, or the commit `ab4db2f` if the tag is not there yet.

## Your routine for each task

| Step | You do |
|---|---|
| 1 | Start a **new** coder session in the `lan-coop` folder |
| 2 | Paste prompt 1 from `docs/PROMPTS.md` with the task number |
| 3 | When it reports, run `npm run check -- Txx` **yourself** |
| 4 | Run the `git diff $KIT -- …` line from `docs/REVIEW.md` (`KIT` = the last seal commit). It must print nothing |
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
| T30 | key, door, falls and returns on one computer (testbed) |
| T31 | the same over LAN, hold R to reset |

## Using Claude Code or another harness

| Harness | Notes |
|---|---|
| Claude Code | `CLAUDE.md` loads `AGENTS.md`. `.claude/settings.json` blocks its file-editing tools from locked files **only when Claude Code is started inside `games/lan-coop`**. Started at the repo root (every cloud session is), it never reads that file and nothing is blocked; the nested `CLAUDE.md` also loads only once a file here is read. So start the build prompt with `cd games/lan-coop` and treat the locked-file check below as the real guard |
| Others | Check whether it reads `AGENTS.md` by itself; prompt 1 tells it to either way. The Claude Code blocks do **not** apply |

**The blocks are not airtight.** An agent that runs scripts can still change files. `npm run check` compares file fingerprints, and `git diff lan-coop-kit` compares with your untouched copy. Your own run of both is the check that counts.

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
