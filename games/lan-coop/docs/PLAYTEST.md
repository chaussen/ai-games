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

| Record | Result |
|---|---|
| Date, network (Wi-Fi or cable), computers, browsers | |
| Delay shown (usual / worst) | |
| Did pushes and stacks look right on all screens? | |
| Did anyone complain of lag without being asked? Quote it | |
| Stutter, jumps in position, disconnects | |

| GO | NO-GO |
|---|---|
| Pushes and stacks look right on all screens and players do not complain of lag | Lag or mismatched views spoil control |

## GATE P2, part 2: T-Toy

Three groups of 2–4 people. Give **no goal** and say only the keys. Watch quietly for at least 5 minutes. Use one sheet per group.

| Observe | Group 1 | Group 2 | Group 3 |
|---|---|---|---|
| Minutes played by their own choice | | | |
| Tricks they invented | | | |
| Games or challenges they made up | | | |
| When did someone first ask "what do we do?" | | | |
| Moments of laughing or shouting at each other | | | |
| What they did **for** or **to** each other (this will shape the helper later) | | | |
| What they tried that the physics did not allow | | | |

| GO | NO-GO |
|---|---|
| At least 2 of 3 groups play 5 minutes by choice **and** invent tricks or games | They soon ask what to do or lose interest |

**A verdict applies only to the version tested.** Write down the git commit (`git log -1 --oneline`). After GO on both, return for the level (P3) handoff and bring these sheets.

## PLAYABLE-7 (after T30): the level rules on one computer

`npm run serve`, open http://localhost:8000/local.html?level=testbed . Character 1: A D W. Character 2: arrow keys. R resets at once.

`testbed` is a test rig for the rules, **not** the first level. Its layout was not designed for fun.

| Check | Result |
|---|---|
| The key (yellow, up high) and the door (purple, on the ledge) are easy to spot | |
| Walk into the pit: the character disappears at the bottom and comes back at its start about 2 s later | |
| Push a box into the pit: it comes back to its place about 2 s later; if someone stands there, it waits | |
| Stand on the other character (or a box) to reach the key: it now floats above the carrier | |
| The carrier falls: the key is back up at its place | |
| One stands on the small plate on the ledge: the lift raises the other one | |
| Both at the door, one with the key: "Level complete" | |
| R puts everything back | |

## PLAYABLE-8 (after T31): the level over LAN

Start the host with the test level: `LEVEL=testbed npm start` (Windows PowerShell: `$env:LEVEL="testbed"; npm start`). Open the printed address in two windows or on two computers.

| Check | Result |
|---|---|
| Both windows show the same key, door, falls and returns | |
| Your HUD says "You fell — back in 2 s" when **you** fall, and counts down | |
| A short tap of R does nothing; holding R for 1 s resets for everyone ("Keep holding R to reset" shows meanwhile) | |
| The key carrier closes their window: the key goes back to its place | |
| Both at the door with the key: "Level complete" on both screens | |
| Is hold-to-reset better than the old instant R? Too slow, too fast, or fine? | |

**Next after PLAYABLE-8:** the first real level (P3b, `docs/PLAN-P3.md` §6). Bring your T-Toy sheets to the design session.
