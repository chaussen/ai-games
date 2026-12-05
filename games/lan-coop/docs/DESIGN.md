> Locked copy of the approved design doc (`lan-coop/charter-v1.md` in the Game Design project). Coding agents: read only what a task card points to. **This handoff covers stages P1, P2 and P3a** (key, door, falls and returns on a test level; decisions LC-D012–LC-D017). The first real level (P3b) and the computer helper (P4) are not in it yet.

# LAN Co-op Playground: Design Doc v1 (working title)

| Field | Value |
|---|---|
| Fingerprint | LC-CH-v1.0 (2026-12-01) |
| State | **APPROVED by John (LC-D011). Nothing is built.** P1–P2 handoff: `lan-coop/build-plan-v1.md` |
| Roles | John routes and approves. Chat: design. Code: weak-model pool |
| Background | `research/pico-park-fun-v1.md`. `qian/charter-v1.md` is an old example and is not the build target |

Status tags: **[LOCKED]** John decided it. **[LEAN]** Chat's proposal, in force unless John rejects it. **[OPEN]** undecided. All numbers are untested starting values.

## 0. Cold pickup

A casual co-op game in the browser, played over a LAN. Characters share a simple physical world with a clear goal: get the key and bring the characters to the door. Players are free to invent how. A level needs at least two characters. Each can be a person or a computer helper. The helper tries to help on its own and may do it badly.

The aim is fun like PICO PARK, with our own game and levels. One level may be worth many plays if it is fun enough. This is the thing to test, not an assumption.

**Non-goals for v1:** language or learning content (not yet), public internet play, phone controls, accounts, scores, polished art.

## 1. Design model [LOCKED]

| Layer | What it does |
|---|---|
| Physics | The basis. Consistent and easy to understand |
| World goal | The basis. Clear and simple |
| Extra rules | Optional, added on top: no touching, ropes, others later |
| Player freedom | Beyond physics, goal and rules, players explore and invent play |

Stacking is something the physics allows. Players may use it or not. It is never a required core mechanic.

### 1.1 Design rules

| ID | Name | Rule | Status |
|---|---|---|---|
| G1 | Goal, Not Method | A level says what to achieve, never how. No obstacle is designed around one required technique | [LEAN] wording of §1 |
| G2 | No Coded Tricks | No "stack" or "carry" feature. General physics rules produce these | [LEAN] wording of §1 |
| G3 | Own Keys, Own Body | A person's keys move that person's character, the same way every time. No group jump | No group jump [LOCKED]; the general rule [LEAN] |
| G4 | Extra Rules Optional | A level may have no extra rule. A rule limits or connects characters; it does not change what keys do | First sentence [LOCKED]; second [LEAN] |
| G5 | Others Matter | A level needs at least its minimum number of characters (first level: 2) | [LOCKED] |
| G6 | Humans First | Levels are designed for people. No level or rule is cut, simplified or rejected because the helper cannot handle it | [LEAN] name for John's reason in LC-D007 |

**How to check G5 [LEAN]:** if the second character does nothing but walk to the door at the end, the level cannot be finished. Count loose boxes when checking: a box can replace a partner. A two-character level should also have at least two different ways through.

## 2. Analysis

| Question | Ruling |
|---|---|
| Unexamined assumption | Solo play with a helper is the same game as co-op. It is not: talk, teasing and surprise from another person are missing. Judge the two separately |
| Substrate | Characters and loose things in one consistent physical world, where each one can help or block another |
| Where skill attaches | Understanding the physics, inventing methods, coordinating with others |
| Dark-twin | Let characters pass through each other and remove joint pushing. If talk and decisions stay the same, the co-op is decoration |
| Identity claim | **[OPEN] Not ready.** "Physics, a goal and freedom" is shared with existing games. The playground tests the fun first |
| Biggest risk | Freedom with nothing that needs a second character (G5), or physics too stiff or too erratic to invent with |

| Relative | Shared | Distance |
|---|---|---|
| PICO PARK | Casual co-op, simple characters, key and door | We stress freedom of method and allow a computer helper. How much it differs is not established |
| Human: Fall Flat | Physics puzzles with several solutions | It is known for deliberately clumsy arm controls; ours stay simple |
| The Lost Vikings | One person can handle a team | It relies on switching between different characters; we reject switching and keep characters identical |
| Moving Out | Moving objects together | Furniture moving is its whole goal |

## 3. Characters and players

| Item | Rule | Status |
|---|---|---|
| Minimum | Each level sets a minimum number of characters. First level: 2. Later levels may need more | [LOCKED] |
| Who | Any character can be a person or a computer helper | [LOCKED] |
| Filling | Helpers fill only missing places: characters = the larger of the level minimum and the number of people | [LEAN] |
| Equality | Same size, weight, strength, movement and abilities | [LEAN] |
| Controls | Left, right, jump | [LEAN] |
| No switching | A person never takes control of a second character | [LOCKED] |
| No commands | No Wait or Follow orders. The helper acts on its own | [LEAN] reading of LC-D006 and LC-D007 |
| Maximum | First level: 4 characters | [LEAN] |
| Disconnect | If people drop below the minimum, a helper takes over that character; otherwise it is removed | [LEAN] |
| Late join | A newcomer replaces a helper; otherwise appears at the start, up to the maximum | [LEAN] |

## 4. Computer helper

It will not play well. **[LOCKED]** That is the accepted cost of single play. It should try, and what it tries should be easy to read.

### 4.1 Approach

| Approach | Gain | Cost | Pick |
|---|---|---|---|
| **A. Helpful habits:** a short priority list reacting to people and object types | No work per level for known object types | Misses clever or unusual plans | **[LEAN]** |
| B. Scripted path for each level | Plays that level better | Work on every level; follows one method and can break when players change the world | Not chosen |
| C. Searches ahead in the simulation to plan | Could handle more situations | Much harder to build and predict | Not now |

### 4.2 Limits

| ID | Rule |
|---|---|
| B-1 | The helper only presses left, right and jump. `bot.js` reads the world and never changes it |
| B-2 | Same physics as a person. No teleport, extra strength or hidden moves |
| B-3 | It holds no level solution. It reacts to people and object types. Plate links come from the level data |
| B-4 | A small icon shows what it is trying: follow, push, step, plate, door, or "?" |
| B-5 | It may fail. It never needs to be clever |
| B-6 | With two or more helpers, only one takes a given job |

### 4.3 First habits, highest priority first [LEAN]

Starting values: "waiting" = a person nearly still for 1 s; "stuck" = no progress for 3 s.

| ID | When | It tries to |
|---|---|---|
| H1 | It is stuck | Drop that aim, show "?", head back toward a person, and not retry the same aim for 5 s |
| H2 | The key is collected and the carrier is at the door, or it carries the key | Go to the door |
| H3 | A person is pushing a box | Get on the same side and push the same way |
| H4 | A person beside a high ledge jumps twice without getting up | Move next to them and hold still as a step |
| H5 | A person waits by something a plate controls, and the plate is empty | Stand on the plate while that person waits or is crossing |
| H6 | A person holds a plate and what it controls can take the helper forward | Use it |
| H7 | Nothing else applies | Stay near the nearest person with a small gap |

Getting around (walking, jumping a low step or small gap) is probably harder than choosing habits. Start with direct movement and a jump when blocked or at a gap it can clear. No full pathfinding at first.

Habits are revised after watching what people do for each other in the co-op tests. A new object type or extra rule may need a new habit, but under G6 its absence never blocks that content.

## 5. World and first level

### 5.1 Physics rules [LEAN]

| ID | Rule |
|---|---|
| P-1 | A character is 1 × 1 unit. Gravity applies; characters and boxes are solid |
| P-2 | Anything resting on a moving thing moves with it |
| P-3 | Push strength adds up along a line of pushers. Each character gives 1. A light box needs 1, a heavy box 2 |
| P-4 | Characters can push each other |
| P-5 | A pressure plate reacts to any character or box resting on it |
| P-6 | A moving platform stops when blocked. It never crushes |
| P-7 | No rolling, tipping or swinging yet. If play needs them, or before ropes, reconsider a physics library |

Starting jump height: 1.5 units.

### 5.2 Playground pieces

Characters, light boxes, one heavy box, a pressure plate linked to a moving platform. Later in the level: key, door, pits.

### 5.3 First level: one screen

| Problem | Possible ways, none required |
|---|---|
| High key | Climb on a character, use boxes, ride the platform |
| Raised exit | Build steps, help from above, move the platform |
| Platform needs weight | A character stays on the plate, or a box is moved there |

**The layout is not designed or tested.** It is drawn after the no-goal test, using what people did. It must pass the G5 check, and the last character must have a way through.

### 5.4 Level events [LEAN]

| Event | Rule |
|---|---|
| Key | Touching collects it. That character carries it. If the carrier falls, it returns to its place |
| Finish | The key carrier and all other characters reach the door |
| Fall | Only the fallen character returns to the start, after 2 s (adjustable) |
| Lost box | Returns to its starting place; if that place is occupied, waits until clear |
| Stuck team | A team reset button restarts the level |

Check that a returned character can still rejoin the team.

**Consequence for solo play:** the helper must also reach the door. If it cannot, that solo run cannot finish (see O1).

## 6. Technical design

| Item | Choice | Status |
|---|---|---|
| Platform | Browser | [LOCKED] |
| Host | One computer runs a Node program using `ws`. It holds the only authoritative game. It can also play through its browser | [LEAN] |
| Clients | Open an address, send key state, draw what the host sends | [LEAN] |
| Core | `sim.js`: movement and rules, no drawing or network code, same input gives same result | [LEAN] |
| Helper | `bot.js` runs with the simulation and produces the same inputs a person does | [LEAN] |
| Physics | Our own general rules (§5.1), no library at first | [LEAN] |
| Drawing | 2D canvas, flat shapes, one fixed screen | [LEAN] |
| Level | Data file | [LEAN] |
| Prediction | None at first | [LEAN] |

Suggested files: `sim.js`, `bot.js`, `level.json`, `render.js`, `input.js`, `server.js`, `client.js`, `index.html`, `local.html`, `sim.test.js`, `bot.test.js`. The local test page runs without the host, with two key sets (A/D/W and arrow keys).

| Network risk | Action |
|---|---|
| One delayed WebSocket message holds up later ones, which can cause stutter on Wi-Fi | Show delay on screen; test early on the network that will be used. If it fails, consider a WebRTC data channel |
| Characters touching each other can make delay very noticeable | Keep the simulation repeatable so correction can be added later; that would be substantial work |
| A firewall or guest network may block devices from reaching each other | Check on the real network at stage P2 |

## 7. Build stages and tests

| Stage | Build |
|---|---|
| P1 | Playground on one computer: movement and §5.1, with automated checks. John approves the feel |
| P2 | Same playground over LAN on four computers |
| P3 | First level with key, door, falls and reset |
| P4 | Computer helper |

The helper comes after the co-op level, because those tests show what help is useful. Until then, one tester can try two characters with the two key sets. This is a test setup, not a game feature.

Groups are 2–4 people. John runs the tests; automated checks do not replace play. A verdict applies only to the version tested.

| Test | After | Question | GO | NO-GO / rethink |
|---|---|---|---|---|
| T-LAN | P2 | Does it hold up over LAN? | In 10 min of free play, pushes and stacks look right on all screens and players do not complain of lag. Record delay | Lag or mismatched views spoil control |
| T-Toy | P2 | Is the physics fun with no goal? | 3 groups; at least 2 play 5 min by choice and invent tricks or games | They soon ask what to do or lose interest |
| T-Level | P3 | Do a goal and free methods create co-op fun? | 3 groups; at least 2 finish within 15 min without method hints, help each other and choose to keep playing | One character can do it all, groups stall on one method, or they quit |
| T-Replay | T-Level, another day | **Known-Answer Test:** is it fun when the answer is known? | At least 2 groups that finished try another run or invent challenges, and still interact | They repeat it quietly or do not want to continue |
| T-Solo | P4 | Is single play acceptable? | 3 new players; at least 2 finish within 15 min, see the helper do something useful, and would play solo again | The helper makes finishing impossible, or players mostly wait on it and quit |

Record the methods each group uses. If all do the same thing, check whether the level or physics limits them.

**Order of judgement:** T-LAN and T-Toy must pass before P3. T-Level must pass before P4; T-Replay can run alongside P4. A T-Solo NO-GO means improving habits, not changing levels (G6), and never stops the co-op game.

**Extra rules (later):** try no touching or ropes as separate switches in the same space. Each may need small layout changes and gets its own test.

## 8. Left to the builder

Colours, shapes, sounds, code names, test layout and tuning controls. Not the rules in §1, §3, §4.2, §5, or the tests in §7. Task cards are written after John approves this doc.

## 9. Open items

| ID | Question | Recommendation |
|---|---|---|
| O1 | If the helper cannot finish a later level, may that level be marked "best with people" instead of changed? | Yes |
| O2 | If solo players are left waiting helplessly, add one "Come here" call? | Not now. Ask John only if T-Solo shows the need |
| O3 | Does play need rotation or swinging? | Decide after T-Toy, and before ropes |
| O4 | Support more than 4 characters? | Decide after T-Replay |
| O5 | What is the identity claim? | Look for it in what players invent |

## 10. Baseline check

| # | Drift question | Must be |
|---|---|---|
| 1 | Does a level require one particular technique? | No |
| 2 | Is stacking, or any trick, a special coded feature? | No |
| 3 | Does anyone's key move another person's character? | No |
| 4 | Can a two-character level be finished with the second character only walking to the door? | No |
| 5 | Must a level have an extra rule? | No |
| 6 | Can a person switch to or command a helper? | No |
| 7 | Does the helper cheat or change the world directly? | No |
| 8 | Was a level or rule weakened because of the helper? | No |
| 9 | Do clients decide positions or game events in LAN play? | No |
| 10 | Is another game's art, character or level layout copied? | No |

Red-flag phrases: "intended solution", "players must stack", "group jump", "shared jump", "switch character", "follow command", "wait command", "bot teleports", "simplify for the bot", "choose your role", "lives left", "XP", "streak".

## 11. Decision Log (append-only, newest first)

| ID | Date | Decision | Status |
|---|---|---|---|
| LC-D017 | 2026-12-05 | John: P3 comes in two drops. P3a: the level rules on a small ready-made test level (`testbed`). P3b: the first real level, drawn from the T-Toy sheets (§5.3) | [LOCKED] |
| LC-D016 | 2026-12-05 | A level may have an open bottom. A body that reaches the bottom edge of such a level has fallen. Levels without it keep a solid bottom edge | [LEAN] |
| LC-D015 | 2026-12-05 | A lost box comes back after 2 s, to its starting place once that place is clear | [LEAN] |
| LC-D014 | 2026-12-05 | After the finish the world keeps running and shows "Level complete". No score, timer, menu or next level | [LEAN] |
| LC-D013 | 2026-12-05 | The key cannot be passed in P3: the carrier keeps it until they fall, leave or the level resets. Revisit after T-Level | [LEAN] |
| LC-D012 | 2026-12-05 | Team reset over LAN: R must be held for 1 s. The one-computer page keeps instant R | [LEAN] |
| LC-D011 | 2026-12-01 | John: approved this design doc and asked for the coder handoff. [LEAN] items are in force and keep that tag | [LOCKED] |
| LC-D010 | 2026-12-01 | Helper uses reactive habits; built after the co-op level passes | [LEAN] |
| LC-D009 | 2026-12-01 | Helpers fill only the places below a level's minimum | [LEAN] |
| LC-D008 | 2026-12-01 | Node host with `ws`; own physics without rotation at first | [LEAN] |
| LC-D007 | 2026-12-01 | John: switching control would limit level design and puzzles; not recommended. Replaces Chat's Switch, Wait and Follow proposal | [LOCKED] |
| LC-D006 | 2026-12-01 | John: the computer character has basic game AI that tries to help on its own; weak play is the cost of single play | [LOCKED] |
| LC-D005 | 2026-12-01 | John: at least two characters are needed to complete a level, maybe more later; each can be a person or the computer | [LOCKED] |
| LC-D004 | 2026-12-01 | John: physics rules and a clear, simple world goal are the basis; extra rules are optional on top; players are free to explore and invent play | [LOCKED] |
| LC-D003 | 2026-12-01 | John: stacking comes naturally from physics; players may use it or not; it is not a required core mechanic | [LOCKED] |
| LC-D002 | 2026-12-01 | John: no group jump; it is not friendly to casual players | [LOCKED] |
| LC-D001 | 2026-12-01 | John: the game runs in a browser, co-op over LAN with fun like PICO PARK; the rope level was only an example | [LOCKED] |
