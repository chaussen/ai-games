# Playtest sheets (for John)

Passing tests do not mean it plays well. These checks are yours. Write the result in the Playtest column of `PROGRESS.md`.

**To play on one computer:** `npm run serve`, open http://localhost:8000/ . Character 1: A D W. Character 2: arrow keys. R resets. Two people can share one keyboard (some keyboards miss keys when many are held).

## PLAYABLE-1 (after T07): moving

| Check | Result |
|---|---|
| Both characters walk and jump; the page shows no error | |
| Walls and ledges stop them cleanly | |
| Quick taps always jump | |
| **Expected not to work yet:** characters pass through boxes and each other; plate and lift do nothing | |

## PLAYABLE-2 (after T10): bodies

| Check | Result |
|---|---|
| Stand on each other and on boxes; no shaking or sinking | |
| Walk with someone on your head: they come along | |
| Jump with someone on your head: both go up | |
| **Expected not to work yet:** pushing, plate, lift | |

## PLAYABLE-3 (after T12): pushing

| Check | Result |
|---|---|
| One character pushes a light box, or the other character | |
| One cannot move the heavy box; two together can | |
| Walking against each other: nobody moves | |
| **Expected not to work yet:** plate, lift | |

## PLAYABLE-4 (after T15): plate and lift

| Check | Result |
|---|---|
| One stands on the plate, the other rides the lift to the high floor | |
| A box on the plate also works | |
| Standing under the lift stops it; nobody is squashed | |
| Jumping on the moving lift works | |

## PLAYABLE-5 and GATE P1 (after T17): do you approve the feel?

Play 10 minutes. Answer each; these are your calls.

| # | Question | Yes / change |
|---|---|---|
| 1 | Walk speed comfortable? | |
| 2 | Jump height (about 1.5 characters) comfortable? | |
| 3 | Does jumping ever feel ignored? | |
| 4 | A jumper lifts **everything** on its head, even a heavy box or two friends. Keep it? | |
| 5 | Pushing: one pusher for light things and a standing character, two for the heavy box. Keep it? | |
| 6 | A heavy box that ends up on one character's head can be carried alone. Keep it? | |
| 7 | Lift speed and positions workable? | |
| 8 | Anything surprising? Is it fun to fool around with, or a bug? | |

**Trying other speed or jump values:** edit `src/shared/constants.js` and refresh the page. `npm run check` will fail while values differ, because many tests expect exact numbers (measured through T17: walk speed 10→12 breaks 22 of 194 tests, jump speed 17→18 breaks 1, jump buffer 6→8 breaks none). When you like a set of values, send them to Claude to update the tests and re-seal. Do not let a coding agent do it.

**GO:** you approve the feel. **NO-GO:** note what is wrong; get a revised handoff before T18.

## PLAYABLE-6 (after T22): two windows

| Check | Result |
|---|---|
| `npm start`, two browser windows: both show the same game | |
| Each window moves only its own character, marked YOU | |
| Delay is shown | |
| Closing a window does not leave its character walking | |

## GATE P2, part 1: T-LAN (after T23)

**Setup:** one computer runs `npm start`. Other computers open the printed `http://…` address (use `http`, not `https`). All on the same network.

| If others cannot connect | Try |
|---|---|
| A firewall question appears on the host | allow Node on **private** networks |
| Still nothing | school and guest Wi-Fi often block devices from seeing each other: use another network or a phone hotspot |
| The address stopped working | the host's address changed: restart and use the new one; keep the host awake |

Four computers, 10 minutes of free play.

**Recorded 2026-12-06 (second sitting, build `08fe447`). Findings and observations only — session facts (head-count, ages, network type, browsers) are left out by John's choice; the one network fact that matters is kept in the delay row.**

| Record | Result |
|---|---|
| Date, network (Wi-Fi or cable), computers, browsers | not recorded (findings only) |
| Delay shown (usual / worst) | **almost none** — usual and worst alike, on the home Wi-Fi network |
| Did pushes and stacks look right on all screens? | yes — nobody saw a push or a stack look different on another screen |
| Did anyone complain of lag without being asked? Quote it | no complaint of lag |
| Stutter, jumps in position, disconnects | none seen |

| GO | NO-GO |
|---|---|
| Pushes and stacks look right on all screens and players do not complain of lag | Lag or mismatched views spoil control |

## GATE P2, part 2: T-Toy

Three groups of 2–4 people. Give **no goal** and say only the keys. Watch quietly for at least 5 minutes. Use one sheet per group.

**Recorded 2026-12-06 (second sitting, build `08fe447`): findings and observations only — no head-count, no ages, no network or browser facts. Only one group played in this sitting; groups 2 and 3 were not run.**

| Observe | Group 1 | Group 2 | Group 3 |
|---|---|---|---|
| Minutes played by their own choice | 5, and nobody needed prompting to keep going | not run | not run |
| Tricks they invented | standing on top of each other; treating R as play — restarting, then restarting again, as a bit of their own | | |
| Games or challenges they made up | none | | |
| When did someone first ask "what do we do?" | never asked | | |
| Moments of laughing or shouting at each other | the restart bit; talk about getting the heavy box onto the lift plate | | |
| What they did **for** or **to** each other (this will shape the helper later) | **for**: pushing a box together (one shared push) — the only help anyone gave. **to**: jumping on top of each other | | |
| What they tried that the physics did not allow | nothing they could not do | | |
| Where the time went | getting the heavy box onto the lift plate | | |

**Groups that played 5 minutes by their own choice and invented something: 1 (group 1). Groups 2 and 3 were not run.**

**The bar was relaxed by John on 2026-12-06, before any verdict was made.** The sheet asked for 2 of 3 groups; it now asks for **one**. His reason: "not enough value to play multiple rounds due to the content limit" — the toy has little to play with, so a second and third group would tell us almost nothing. This relaxed bar is the one that applies to **T-Toy only**; GATE P3's T-Level bar (three groups on a real level, at least two finishing without being told the method) stays as it is, because a level has the content that makes several groups worth running.

| GO | NO-GO |
|---|---|
| At least 1 group plays on for 5 minutes by their own choice, needs no prompting, and invents tricks of their own | They soon ask what to do, or go quiet with nothing of their own |

**Verdicts (2026-12-06, build `08fe447`): T-LAN GO · T-Toy GO.** The record meets the relaxed bar: one group played on for 5 minutes without prompting, invented standing on each other and treating R as play, and never asked "what do we do?". Only one group was run, so this is one group's evidence, not three groups' — the finding it supports is about staying interested, not about how many ways a group can play. The findings that shape the helper (P4) and the first level (P3b):

- Players already cooperate by themselves: shared pushes, standing on each other, a plate and a lift. The rules they reached for are the ones the level should keep.
- Nobody asked "what do we do?", yet the group also made no game of its own and went quiet after the restart bit. The toy is worth playing but thin on content: the level must carry the interest, not the playground.
- One observation from John on that thinness: "there is really limited content to play with. i prefer at least a complete level with multiple platforms and a bit challenge to give more value on playtest".
- Design calls John made from the same sitting, for the first level only: design it for 2–4 players and make sure it still works with 2; a first clear try of about 5 minutes; keep the box, the balcony and the lift; do **not** let boxes get onto the lift plate as a way to win; no changes to physics now.
- Nothing in the toy needs to be blocked: no attempt they made was refused by the physics.

**A verdict applies only to the version tested.** `git log -1 --oneline` at this sitting: `08fe447 lan-coop: join QR code and address on npm start and the host page`. After GO on both, return for the level (P3) handoff and bring these sheets.

## PLAYABLE-7 (after T30): the level rules on one computer

`npm run serve`, open http://localhost:8000/local.html?level=testbed . Character 1: A D W. Character 2: arrow keys. R resets at once.

`testbed` is a test rig for the rules, **not** the first level. Its layout was not designed for fun.

| Check | Result |
|---|---|
| The key (yellow, up high) and the door (purple, on the ledge) are easy to spot | yes — both were used, but see finding 2 below for how |
| Walk into the pit: the character disappears at the bottom and comes back at its start about 2 s later | works as written — and the 2 s wait reads as a pause, not as play (John's call, finding 3 below) |
| Push a box into the pit: it comes back to its place about 2 s later; if someone stands there, it waits | yes — reported by John on 2026-12-06 (afterwards, in the questions about this build): the box came back to its place after a fall |
| Stand on the other character (or a box) to reach the key: it now floats above the carrier | yes — this is one way the key was taken |
| The carrier falls: the key is back up at its place | yes — reported by John the same day: the key went back when the player carrying it fell |
| One stands on the small plate on the ledge: the lift raises the other one | yes for a person; a **box** cannot be put on the lift (finding 1 below) |
| Both at the door, one with the key: "Level complete" | **yes** — the words appeared, and only after **both** characters stood at the door with the key held; with one alone at the door nothing finished. Reported by John on 2026-12-06 after the sitting (from memory of that sitting, not a new run) |
| R puts everything back | yes — reported by John the same day: R reset everyone (that build had instant R) |

**What the play showed (2026-12-06, build `08fe447`). `testbed` is a rules rig, and these are its layout findings, not rule bugs:**

1. **The lift cannot carry a box, in either position.** John: "the lift just can't load box because the plate is a bit higher." In `levels/testbed.json`: the plate is 10 units thick and sits **on top of** the ledge (`plate1` y 1440–1450 on ledge top 1450), so a box parked on it rests 10 units above the raised platform (`lift1` `to` y 1450) and snags on that step when pushed across. At the low end the platform top is 40 units **above** the floor it serves (`from` y 1660, `floorR` top 1700), so a box on the floor can never be pushed onto it either — pushing moves things sideways only.
2. **One player can reach the key and the door without the lift or a box.** John: "player can get key and travel to the door by another way: use the jumping tolerance to jump from very edge of the previous platform to the door without help of lift or box." The ledge top is 250 units above the floor (1450 vs 1700) and a jump clears 153 (`JUMP_SPEED`); from the very edge of a low platform, a box or a friend's head (surface 1600) the feet reach 1447, which clears the ledge by **3 units**, and the forgiveness rules (`JUMP_BUFFER_TICKS` 6, `COYOTE_TICKS` 6) make that tight take-off stick. So the co-op route is not the only route.
3. **The fall wait is too long for this game.** John: "fall and reborn shouldn't need to wait for 2 seconds. it can just fall from the same spot. ie bottom to top and gameplay continues. this fits casual style better." Recorded as decision **D8** in `docs/PLAN-P3.md` §2 — see the consequences there (it needs John's own edit of `constants.js` and the locked fall tests, then a re-seal).

**Verdict: the rules work; the testbed layout does not hold as a puzzle.** The cell is recorded, so the gate for T31 is open. The three rows that were blank in that sitting — box-in-pit return, key returned when the carrier falls, R reset — were answered by John on 2026-12-06 afterwards, in the questions asked in the chat (he cannot open this file inside the harness): yes to all three, the R row being the instant R of that build.

## PLAYABLE-8 (after T31): the level over LAN

Start the host with the test level: `LEVEL=testbed npm start` (Windows PowerShell: `$env:LEVEL="testbed"; npm start`). Open the printed address in two windows or on two computers.

**How to test it — two windows on one computer is enough.**

1. Start the host. It prints its own address and the page shows the join address and a QR code in a panel at the top right.
2. Open the address in the first window, then in a second window (another computer uses the network address the host prints). Each window's HUD line names its own character — "You are c1 — players 2" in one, "You are c2 …" in the other. A fifth window gets "Game is full": the level allows four.
3. Controls in every window are the same: A / D or ← / → to walk, W / ↑ / Space to jump, and R to reset — **held**, not tapped.
4. Then take the table rows in order: walk your own character into the pit and read your countdown ("You fell — back in 2 s", then "back in 1 s"); push the box towards the pit and watch it come back to its place in the level; hold R for one second in **one window only** and watch both windows restart at once ("Keep holding R" should be showing while you hold); then tap R once and check nothing happens; take the key, close one window's page, and check the key returns to its place; then put both characters at the door with the key and read "Level complete" in both windows.
5. **Do not look for a solution to this level.** The PLAYABLE-7 findings still hold here — the lift cannot carry a box, and a jump can skip the co-op route. This is a rules testbed: what is being tested is what the LAN page does with the rules, not whether the level can be finished by design.
6. The last row is a judgement, not a fact. Say "too slow", "too fast" or "fine", and name the delay you felt. The 2 s return rule sealed now is the one the countdown row checks; decision D8 (fall back in at once) is **not** applied yet, so that row is the one to fill now.

| Check | Result |
|---|---|
| Both windows show the same key, door, falls and returns | yes — John played with two players and said "all good"; the key-return row below is his own answer, so the shared state was seen on both sides |
| Your HUD says "You fell — back in 2 s" when **you** fall, and counts down | yes — John: "i can see 2 seconds after fall", so the countdown was in his own window at the moment he fell |
| A short tap of R does nothing; holding R for 1 s resets for everyone ("Keep holding R to reset" shows meanwhile) | yes on both sides — John: "short R does not reset any more", and on 2026-12-06 he answered that holding R did reset everyone |
| The key carrier closes their window: the key goes back to its place | yes — John, 2026-12-06: he saw the key back in its place when one player closed their window |
| Both at the door with the key: "Level complete" on both screens | yes — John, 2026-12-06: both windows showed it |
| Is hold-to-reset better than the old instant R? Too slow, too fast, or fine? | **fine** — John, 2026-12-06: the hold reset everyone and 1 s felt right |

**PLAYABLE-8 is filled** (all six rows, from John's own words of 2026-12-06; the last three came from the questions asked in the chat, because he cannot open this file inside the harness). The gate for the next batch (`docs/PLAN-P3.md` §9, PLAYABLE-8 → no T32 before this cell) is therefore open.

**If decision D8 (`docs/PLAN-P3.md` §2, John 2026-12-06) is applied before T31, the "You fell — back in 2 s" row changes:** there is no wait and no countdown to check; instead check that a body that falls out comes back at once, at the same x, entering from the top still falling, and that play keeps going. **D8's mechanism:** the character's own keys steer it while it falls, so look at whether you can aim it onto a ground — from the top of a level there is about seven character widths of sideways room, and less the shorter the drop. Boxes come back to their place in the level (`docs/PLAN-P3.md` §2 D5). John fills whichever row matches the rule that is sealed at the time.

**Next after PLAYABLE-8:** the first real level (P3b, `docs/PLAN-P3.md` §6 L1). The T-Toy findings are already in this file (GATE P2, part 2), recorded 2026-12-06 on build `08fe447`; bring that section to the design session.
