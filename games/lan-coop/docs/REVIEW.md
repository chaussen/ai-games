# Review checklist (for a fresh session)

## 1. Evidence first

| Step | Command | Bad sign |
|---|---|---|
| Real result | `npm run check -- Txx` | anything but PASS |
| Locked files untouched since the last seal. `KIT=$(git log -1 --format=%h -- test/MANIFEST.sha256)` is the commit that last sealed the kit (P3 kit; P1–P2 kit was `ab4db2f`). No tag needed | `git diff $KIT -- test/locked test/MANIFEST.sha256 tools src/shared/constants.js AGENTS.md CLAUDE.md .claude docs/SPEC.md docs/DESIGN.md docs/TEST-GUIDE.md package.json` | **any output** |
| What changed | `git log --oneline $KIT..HEAD -- .` and `git diff --stat $KIT..HEAD -- .` | files outside the task cards |

The `git diff $KIT` line is the real protection. A seal commit made by anyone but John is itself a red flag: check `git log -- test/MANIFEST.sha256`. The hash check inside `npm run check` can be defeated by an agent with a shell; this comparison with the tagged original is harder to fake, and John can run it himself.

## 2. Cheating and shortcuts (search `src/`)

| Look for | Why |
|---|---|
| test ids or numbers from tests: `'h'`, `'b1'`, `1600`, `700`, `'test'`, `NODE_TEST`, `FUZZ` | passing by recognising the test |
| `if` branches about a particular level, id or position | breaks "No Coded Tricks" |
| a `catch` that hides errors, or empty handlers other than the socket `error` listener | silent failures |
| module-level mutable state in `src/shared/` | breaks replay |

## 3. Design drift

| Question | Must be |
|---|---|
| Is stacking, carrying or lifting written as a special "feature" instead of general rules? | No |
| Can one player's keys move another player's character (other than by physics)? | No |
| Does any player page decide positions or run `step`? | No |
| Was anything added that no task asked for (art, sound, menus, scores, key, door, bot)? | No |

Red-flag phrases in code or notes: "intended solution", "players must stack", "group jump", "shared jump", "switch character", "follow command", "wait command", "bot teleports", "simplify for the bot", "choose your role", "lives left", "XP", "streak".

## 4. Five ways real play breaks (each has locked tests; try your own variation)

| # | Situation | A person expects |
|---|---|---|
| 1 | A very quick jump tap, especially over LAN | the jump happens |
| 2 | Switching window, closing a tab or losing Wi-Fi while holding a key | nobody's character keeps walking |
| 3 | A 144 Hz screen, or the computer freezing for 2 seconds | same game speed; no fast-forward burst |
| 4 | A broken, huge or hostile message, or a strange web address | the game goes on; no private file is served |
| 5 | A player leaves, or a fifth tries to join, while characters are stacked or riding a lift | others fall naturally; nothing overlaps or crashes |

## 5. What tests miss (found at the GATE P2 review, `docs/REVIEW-P2.md`)

| Check | How |
|---|---|
| Can a person read the screen? | Screenshot from a real browser (`npm run serve` or `npm start` + Playwright). Fake-canvas tests do not see colours |
| Does each PROGRESS note match the code? | Pick one claim per task and find it in `src/` |
| One copy of each world question | `grep -n "function supportOf\|function moveBlocked\|function liftChain\|function placeAtSpawn\|function allCharIds" src/shared` prints only `world.js` |
| Gates respected | the first commit of the task after a gate is later than the gate's Playtest entry |
| Commits say who built them | `Agent:` trailer present |

## 6. Quality

Files under 200 lines, functions under about 40, names that match SPEC words, no leftover debug output. Report simplifications that keep every test passing.
