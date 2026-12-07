# Engineering Spec: LAN co-op playground (stages P1, P2 and P3a)

**Spec ID:** LC-SPEC-1.1 (P3a added 2026-12-05: §14–§17 and the amendments marked **P3**) · **Design source:** `docs/DESIGN.md` · **This file is locked.**

If this spec and a locked test disagree, **stop and write `BLOCKED.md`**. Do not pick one silently.

Read only the sections your task card names.

| § | Topic | First needed in |
|---|---|---|
| 1 | Architecture and file map | T00 |
| 2 | Units, constants, coding rules | T01 |
| 3 | Rectangles | T01 |
| 4 | Level format | T02 |
| 5 | World state and public API | T02 |
| 6 | Physics rules | T03–T16 |
| 7 | Input latch, stepper, keyboard | T06 |
| 8 | Drawing and the local page | T07 |
| 9 | Network messages | T18 |
| 10 | Session | T19 |
| 11 | Static files and LAN addresses | T20 |
| 12 | Host server and `npm start` | T21 |
| 13 | LAN player page | T22 |
| 14 | Level v2 and falls (P3) | T25–T27 |
| 15 | Key, door, finish (P3) | T28–T29 |
| 16 | Drawing the level (P3) | T30 |
| 17 | The level over LAN (P3) | T31 |

---

## §1 Architecture

| Layer | Folder | May import | Must not use |
|---|---|---|---|
| Physics (pure) | `src/shared/` | only `src/shared/` | DOM, network, files, clocks, randomness |
| Browser | `src/client/` | `src/shared/`, `src/client/` | Node modules |
| Host | `src/server/` | `src/shared/`, `src/server/`, Node, `ws` | DOM |

- The **host runs the only real game**. Player pages send key states and draw what the host sends. No prediction, no physics on the player page.
- The local test page runs the same physics in the browser, with no game host.
- `src/shared/sim.js` is the only physics file that tests, pages and the host import. You may split its inside into more files in `src/shared/` (suggested: `world.js`, `motion.js`, `push.js`, `platforms.js`).

## §2 Units, constants, rules

| Item | Value |
|---|---|
| Position unit | integer. 100 units = 1 character width |
| Axes | `x` right, `y` **down**. A rect's `x,y` is its **top-left** corner |
| Tick | 60 per second |
| Constants | `src/shared/constants.js` (locked). Always import them. Never type their numbers into your code |

| Rule | Why |
|---|---|
| Only integers in the simulation. No `* 0.5`, no `/` without `Math.floor` | Same result on every machine; exact contact |
| No `Date.now`, `new Date`, `performance.now`, `Math.random` in `src/shared/` | Tests replay games exactly. `npm run check` fails the build |
| Movement is done **one unit at a time** | Exact contact, no "almost touching", no passing through walls |
| The world object holds only plain data (no classes, `Map`, `Set`, functions) | It is copied through JSON in tests and sent over the network |
| No special code for particular situations (no "if two characters are near the ledge") | Design principle **No Coded Tricks** |

## §3 Rectangles (`geom.js`)

| Function | Returns |
|---|---|
| `overlaps(a, b)` | true if the areas share space. Touching edges is **false** |
| `overlapX(a, b)` | shared horizontal length, 0 or more |
| `overlapY(a, b)` | shared vertical length, 0 or more |
| `isOnTopOf(upper, lower)` | `upper.y + upper.h === lower.y` **and** `overlapX > 0` |
| `isDirectlyAhead(mover, other, dir)` | `dir` is `1` or `-1`. Touching side edges in that direction **and** `overlapY > 0` |

## §4 Level format and `parseLevel(data)`

```json
{
  "name": "playground", "width": 3200, "height": 1800,
  "minCharacters": 2, "maxCharacters": 4,
  "spawns":    [{ "x": 150, "y": 1600 }],
  "solids":    [{ "id": "floor", "x": 0, "y": 1700, "w": 3200, "h": 100 }],
  "boxes":     [{ "id": "box1", "x": 1400, "y": 1600, "w": 100, "h": 100, "weight": 1 }],
  "plates":    [{ "id": "plate1", "x": 1150, "y": 1690, "w": 150, "h": 10 }],
  "platforms": [{ "id": "lift1", "w": 250, "h": 40, "from": { "x": 800, "y": 1660 },
                  "to": { "x": 800, "y": 1100 }, "speed": 4, "plates": ["plate1"] }]
}
```

`parseLevel` returns a **deep copy**. It throws `LevelError` (message must contain the quoted word) when:

| Check | Message contains |
|---|---|
| `data` is not an object, or a list above is missing or not an array | `level` |
| Any size, position, weight or speed is not an integer | the object's id |
| Any `w` or `h` is 0 or less; box `weight` below 1 | the object's id |
| Two objects (solids, boxes, plates, platforms) share an id | that id |
| An id matches `^c\d+$` (reserved for characters) | that id |
| `minCharacters` below 1 or above `maxCharacters` | `minCharacters` |
| Fewer spawns than `maxCharacters` | `spawn` |
| Anything is outside `0..width` × `0..height` (platforms: at **both** `from` and `to`) | the id (or `spawn`) |
| A box overlaps a solid, a box, or a platform at `from` | the box id |
| A spawn (100×100) overlaps a solid, a box, or a platform at `from`. Spawns may overlap each other | `spawn` |
| A platform at `from` overlaps a solid | the platform id |
| `from` and `to` differ in both axes, or are equal | the platform id |
| `speed` not in 1..30 | the platform id |
| A platform lists a plate id that does not exist | the unknown plate id |

**P3:** levels may also have `bottom`, `key` and `door`. Their rules are in §14.1.

## §5 World state and public API (`sim.js`)

### World object

| Field | Content |
|---|---|
| `tick` | integer, starts at 0 |
| `level` | the parsed level. **Never changed** |
| `chars` | `{id, x, y, w, h, vy, grounded, jumpWasDown, coyote, buffer}`, sorted by id number |
| `boxes` | `{id, x, y, w, h, weight, vy, grounded}` in level order |
| `platforms` | `{id, x, y, w, h}` in level order (the rest is read from `level`) |
| `plates` | `{id, x, y, w, h, pressed}` in level order |
| `out` | **P3** (§14): bodies that fell, `{id, kind, back, x}` |
| `key` | **P3** (§15): `{x, y, w, h, carrier}` or `null` |
| `finished` | **P3** (§15): `false`, or the tick the level was finished |

You may add more plain-data fields. A new world has `vy: 0`, `jumpWasDown: false`, `coyote: 0`, `buffer: 0`, and `grounded`/`pressed` already computed.

### API

| Function | Behaviour |
|---|---|
| `createWorld(level, {ids} = {})` | `level` comes from `parseLevel`. Default ids: `c1`…`c<minCharacters>`. Character `cN` starts at `level.spawns[N-1]`. Throws on: more ids than `maxCharacters`, a repeated id, or an id that is not `c1`…`c<maxCharacters>` |
| `step(world, inputs = {})` | Advances exactly one tick. **Changes `world` and returns it.** `inputs` is `{ c1: {left, right, jump} }`. Only the value `true` counts. Missing or `null` means no keys. Left and right together mean stand still |
| `snapshot(world)` | A **new** plain object: `{tick, chars:[{id,x,y,w,h,grounded}], boxes:[{id,x,y,w,h,weight}], platforms:[{id,x,y,w,h}], plates:[{id,x,y,w,h,pressed}], out:[{id,kind,back,x}], key:{x,y,w,h,carrier} or null, finished:<bool>}`. Exactly these keys (**P3** added the last three) |
| `addCharacter(world, id)` | Same id checks as `createWorld`; throws if present. Position: see below. Keeps `chars` sorted. Returns the new character |
| `removeCharacter(world, id)` | Removes it. Returns `true`, or `false` if absent |
| `resetWorld(world)` | Returns a **new** world from the same level with the same character ids |

**Position for an added character:** try its own spawn (`spawns[N-1]`). If that area overlaps a solid, platform, box or character, move up 100 units at a time while `y >= 0`. If no free place is found, try the other spawns in list order the same way. If none, throw.

## §6 Physics rules

Words used below:

| Word | Meaning |
|---|---|
| **Body** | a character or a box. Bodies move and fall |
| **Fixed** | a solid, a platform, or the world edge. Bodies never move fixed things |
| **Blocked** | moving 1 unit would overlap a fixed thing or a body that is not moving with it |

### §6.1 Order of one tick (never change this order)

1. Read inputs. `tick` goes up by 1.
   - **1b (P3) Returns** (§14.4).
2. **Platforms:** read each plate from current positions, then move platforms (§6.7).
3. **Grounded:** compute `grounded` for every body (§6.2). Then handle jump presses (§6.3).
4. **Vertical motion** of all bodies (§6.4).
5. **Walking** (§6.5).
6. Recompute `grounded` and `pressed`. Remember each character's jump key as `jumpWasDown`.
   - **6b (P3) Level events**, in this order: falls (§14.3), key (§15.1), finish (§15.2).

### §6.2 Gravity, grounded, support

- A body is **grounded** when something is directly below it (`isOnTopOf`): a solid, platform, body, or the world's bottom edge.
- **Support** of a body (used for carrying): of all things directly below it, the one with the **largest `overlapX`**. Tie: world edge or solid first, then platform, then body; among the same kind, the lower id in list order. A body is a **rider** of X only if X is its support.
- Each tick, every body: `vy = min(vy + GRAVITY, MAX_FALL)`.

### §6.3 Jump (design: casual-friendly)

| Version | Task | Rule |
|---|---|---|
| Basic | T05 | A **new press** (held now, not held last tick) while grounded sets `vy = -JUMP_SPEED`. Apply it after gravity, so the first tick moves exactly `JUMP_SPEED` up |
| Forgiving | T16 | Per character each tick: new press → `buffer = JUMP_BUFFER_TICKS`, else `buffer` counts down to 0. Grounded → `coyote = COYOTE_TICKS`, else `coyote` counts down to 0. If `buffer > 0` and (grounded or `coyote > 0`): `vy = -JUMP_SPEED`, then set **both** to 0 |

Holding the key never jumps twice. Order inside step 3: first compute grounded for everyone, then apply gravity and jumps.

With the shipped constants: jump height 153, back on level ground on the 35th tick (tick of the press counts as 1).

### §6.4 Vertical motion

- Handle bodies **from lowest to highest** (largest `y + h` first, then id in list order: characters before boxes). Sort once, at the start of step 4.
- Each body moves `|vy|` single units.

**Down:** if blocked by anything (fixed **or** body), stop and set `vy = 0`.

**Up (T03–T09):** same: blocked by anything → stop, `vy = 0`.

**Up with lifting (T10 on):** a rising body lifts the bodies above it.
- For each single unit, collect the **lift chain**: the rising body, plus every body directly on top of any chain member (`isOnTopOf`), repeated until no more are found. Any weight.
- If **any** member is blocked above by a fixed thing, **nobody** in the chain moves; the rising body sets `vy = 0`.
- Otherwise move **all** members up 1.
- This rule covers a body in the air too: once the rising body touches it, it is part of the chain.
- Lifting does not change the lifted body's `vy`.

### §6.5 Walking and pushing

Direction `d` is `1` (right) or `-1` (left). A character is **walking** `d` if exactly one of left/right is held.

Walking happens in `WALK_SPEED` **rounds**. In each round, go through the walking characters in id order. Each tries to move 1 unit (its **push group** moves together). A character that already moved **as a member of a push group** in this round is skipped. Being carried does **not** count: a rider that is also walking still takes its own step.

Build the stages in this order:

| Task | Rule for one step |
|---|---|
| T04 | Move if not blocked by a fixed thing |
| T08 | …or by a body |
| T09 | Add **carrying** (§6.6) |
| T11 | A walker may push **one** thing of weight 1 directly ahead (a weight-1 box, or a character that is not walking), and only if that thing has **nothing** directly ahead of it |
| T12 | Replace the T11 rule with the full **push group** below |

**Push group (T12):**

1. Start: `members = {walker}`.
2. Repeat until nothing new is added:
   - **Ahead:** for each member, every thing directly ahead (`isDirectlyAhead(member, thing, d)`). A fixed thing → the whole group is **blocked**. A body → add it.
   - **Helpers:** every character that is walking `d`, that has some member directly ahead of it, **and has no fixed thing directly ahead of itself** → add it.
3. **Strength** = number of members that are characters walking `d` × `CHAR_PUSH`.
4. **Load** = sum over all other members: box → its `weight`; character not walking → `IDLE_CHAR_LOAD`; character walking the opposite way → `OPPOSING_CHAR_LOAD`.
5. If not blocked and `strength >= load`, every member moves 1 unit. Otherwise nobody moves.

Riders are **not** group members and add no load. A body on a box rides along; it is not pushed.

Examples (all touching, left to right, `→`/`←` = walking):

| Line | Result |
|---|---|
| `W→ box(1)` | moves |
| `W→ idle` | moves |
| `W→ box(1) box(1)` | stuck |
| `W→ W→ box(1) box(1)` | moves |
| `W→ heavy(2)` | stuck |
| `W→ W→ heavy(2)` | moves |
| `W→ ←W` | stuck |
| `W→ W→ ←W` | moves right |
| `W→ W→ heavy(2) ←W` | stuck |
| `W→ heavy(2) ←W` | stuck |
| two walkers stacked, both touching `heavy(2)` | moves (both are members) |

### §6.6 Carrying (design rule P-2)

When bodies move sideways by 1 (a push group, or a platform):

1. **Before moving**, find the riders: bodies whose **support** (§6.2) is a moving thing and that are not moving things themselves.
2. Move the group.
3. Move each rider 1 unit in the same direction if it is not blocked. Treat riders as a set that moves **front first** (for `d = 1`, largest `x` first; for `d = -1`, smallest `x` first; tie: list order).
4. A rider that moved carries **its** riders the same way. A rider that is blocked stays, and so do the riders on it.

Decide supports from positions before anything has moved. Riders do not push: a rider that meets a body just stays. Carrying is only sideways here; vertical riding comes from gravity (§6.4), lifting (§6.4) and platforms (§6.7).

### §6.7 Plates and platforms

**Plate (T13):** not solid. `pressed` = some body `overlaps` its rect. Computed at creation, at step 2 and at step 6.

**Platform (T14, T15):**
- Wants to be at `to` if **any** of its `plates` is pressed, else at `from`.
- Moves up to `speed` single units per tick toward that point, never past it. Platforms move in level order.
- Solid for all bodies. It never pushes a body sideways or downward and never overlaps a body or solid.

| Direction | For each 1-unit step |
|---|---|
| **Up** | Collect the lift chain (§6.4) of every body directly on top of the platform. If the platform or any chain member would hit a fixed thing (not counting this platform), or the platform would overlap a body outside the chain, **stop**. Else move the platform and the chain up 1 |
| **Down** | If the platform would overlap a solid, another platform, or any body, **stop**. Else move it down 1; then each former rider (support was this platform) moves down 1 if free, then its riders, bottom first |
| **Sideways** | Find riders first. If the platform would overlap a solid, another platform, or a body that is **not** one of its riders (or a rider of a rider), **stop**. Else move the platform 1, then carry the riders (§6.6). A blocked rider stays; the platform still moves |

A stopped platform tries again next tick. Nothing is ever crushed.

## §7 Input latch, stepper, keyboard (T06)

**`createInputLatch()`** → `{ set(input), take(), clear() }`
- `set({left,right,jump})` records the keys now held. Only `true` counts. `set(undefined)` means none.
- `take()` returns `{left,right,jump}`: a key is `true` if it was `true` in **any** `set` call since the previous `take`, **or** it is held now. Then it forgets which keys were `true` in earlier `set` calls (it still remembers what is held now). So a key released after a `take` is `false` at the next `take`.
- `clear()` forgets everything.

**`createStepper({tickMs = 1000/60, maxTicks = 5})`** → `{ advance(elapsedMs) }`
- Adds the time to a store and returns how many whole ticks fit, keeping the remainder.
- If more than `maxTicks` fit, return `maxTicks` and **empty the store** (no catch-up burst).
- Negative, `NaN`, infinite or missing input returns 0 and changes nothing.

**`createKeyboard(bindings)`** → `{ keyDown(code), keyUp(code), take(), current(), releaseAll() }`
- `bindings` is `{ name: { left:[codes], right:[codes], jump:[codes] } }`. Codes are `KeyboardEvent.code`.
- `keyDown` / `keyUp` return `true` if the code is bound.
- `current()` → `{ name: {left,right,jump} }` for keys held **now**.
- `take()` → same shape, but taps since the last `take` count (use one input latch per name).
- `releaseAll()` releases every key **and** forgets taps.

## §8 Drawing and the local page (T07)

**`render(ctx, level, state, {you} = {})`**
- `state` has the shape of `snapshot` (extra keys are fine). Never change `state` or `level`.
- Scale every position and size by `RENDER_SCALE`.
- Order (**P3** adds door and key, §16): (1) first call is `fillRect(0, 0, level.width*S, level.height*S)` for the background; then exactly one `fillRect` with the scaled rect for each: (2) solid, (3) platform, (4) plate, (5) box, (6) character.
- Character `cN` uses `CHAR_COLORS[N-1]`. Draw its fill with that exact string.
- A pressed plate uses a different `fillStyle` from an unpressed one.
- A box with `weight > 1` shows the weight as text (`fillText("2", …)`).
- For the character whose id is `you`: a `strokeRect` around it (within 4 pixels of its scaled rect) and `fillText("YOU", …)` above it. No other character gets them.
- Use only flat shapes and text. **No art in this stage.**

**`startLocal({window, canvas, levelData})`** → `{ getWorld(), stop() }`
- Only use what is passed in: `window.addEventListener`, `window.removeEventListener`, `window.document` (same two methods, plus `.hidden`), `window.requestAnimationFrame`, `window.cancelAnimationFrame`.
- `parseLevel(levelData)`, `createWorld`, a keyboard with `LOCAL_BINDINGS`, a stepper.
- Frame loop: the **first** frame only records the time. Later frames: `ticks = stepper.advance(now - last)` using the timestamp given to the frame callback; for each tick `step(world, keyboard.take())`; then `render`. Call `take()` **only inside** a tick, so a tap is not eaten by a frame with no tick.
- `keydown`: if the code is bound or is `RESET_KEY`, call `preventDefault()`. `RESET_KEY` (not auto-repeat) replaces the world with `resetWorld(world)` at once.
- Window `blur`, or document `visibilitychange` while hidden → `releaseAll()`.
- `stop()` cancels the frame and removes every listener it added.

`public/local.html` is ready-made. Open it with `npm run serve`.

## §9 Network messages (T18)

JSON text over WebSocket at path `/ws`.

| From | Message |
|---|---|
| Player | `{t:"hello", v:<integer>}` |
| Player | `{t:"input", left:<bool>, right:<bool>, jump:<bool>}` — sent only when it changes |
| Player | `{t:"reset"}` |
| Player | `{t:"ping", id:<finite number>}` |
| Host | `{t:"welcome", v:<PROTOCOL_VERSION>, you:"c2", level:<parsed level>}` |
| Host | `{t:"full"}` then close |
| Host | `{t:"error", reason:"version"}` then close |
| Host | `{t:"state", tick, chars, boxes, platforms, plates, out, key, finished, players:["c1",…]}` — snapshot plus players (**P3**: §17) |
| Host | `{t:"pong", id}` |

**`parseClientMessage(raw)`** returns `null` unless: `raw` is a string; its length is at most `MAX_MESSAGE_CHARS`; it is valid JSON for a plain object; `t` is one of the four player types; every field has the right type (`v` an integer; `id` a finite number). The result contains **only** the listed fields. It never throws.

## §10 Session (T19, `session.js`, no networking)

Session object has at least `{ level, world }`. Tests read `session.world` and `session.level`.

| Function | Behaviour |
|---|---|
| `createSession(level)` | World with the minimum characters, none owned. (**P3**: the character counts below use `allCharIds`, §17) |
| `join(session, clientId)` | Already joined → same char id. Else the lowest **unowned** existing character. Else, if fewer than `maxCharacters`, `addCharacter` with the lowest free `cN`. Else `null` |
| `leave(session, clientId)` | Unknown → nothing. Else free the character and forget its input. If characters `> minCharacters`, remove it; else it stays, receiving no keys |
| `setInput(session, clientId, input)` | Feed that player's input latch. Unknown client → nothing |
| `requestReset(session)` | Reset happens at the **start of the next tick** |
| `tickSession(session)` | Apply a pending reset (`resetWorld`); `step` with each owned character's `latch.take()`; return `snapshot` |
| `listPlayers(session)` | Owned character ids, sorted by number |

## §11 Static files and LAN addresses (T20)

**`resolveStatic(urlPath)`** returns an absolute file path (inside the project root, found from this file's own location) or `null`. Never throws.

| Allowed URL | File |
|---|---|
| `/`, `/index.html` | `public/index.html` |
| `/local.html` | `public/local.html` |
| `/src/shared/<file>.js` | same path |
| `/src/client/<file>.js` | same path |
| `/levels/<file>.json` | same path |

Safest method: remove the query string, then accept only (a) the exact strings in the first two rows, or (b) a match of `^/(src/shared|src/client)/[A-Za-z0-9_-]+\.js$` or `^/levels/[A-Za-z0-9_-]+\.json$`. No decoding is needed because `%`, `\` and `..` never match. Return `null` if the file does not exist.

**`contentType(filePath)`**: `.html` → `text/html; charset=utf-8`; `.js` → `text/javascript; charset=utf-8`; `.json` → `application/json; charset=utf-8`; anything else `application/octet-stream`.

**`lanUrls(interfaces, port)`**: for every entry with `family` `"IPv4"` or `4` and `internal === false`, in object order, `http://<address>:<port>/`. Missing lists are skipped.

## §12 Host server

**`createGameServer({level | levelPath, port = 0, host = "0.0.0.0", tickMs = 1000/60, autoTick = true})`** → Promise of `{ port, session, tick(), close() }`
- `level` is raw level data; `levelPath` is a JSON file. Either goes through `parseLevel`.
- One Node `http` server: files by §11 (`404` for `null`, only `GET`; header `Cache-Control: no-store`). One `WebSocketServer` on the same server, `path: "/ws"`, `maxPayload: MAX_MESSAGE_CHARS`.
- `port` in the result is the real port (`server.address().port`). Reject the promise if listening fails.
- **Every socket gets an `error` listener.** Without it one bad frame crashes the host.
- Ignore binary frames. Ignore anything `parseClientMessage` rejects.
- `ping` → reply `pong` at once, even before hello.
- `hello` with `v !== PROTOCOL_VERSION` → send `error`, close. Full → send `full`, close. Else `join`, send `welcome`. A second `hello` is ignored.
- `input` and `reset` are ignored before a successful hello.
- Socket close → `leave`.
- `tick()` runs `tickSession` once and sends the `state` message (the same text) to every joined socket that is open. Skip a socket whose `bufferedAmount` is above 65536, so a slow player does not collect delay.
- `autoTick: true`: a `setInterval` of about 4 ms feeds the elapsed time (`performance.now()`) into `createStepper({tickMs})` and calls `tick()` that many times.
- `close()`: stop the timer, terminate all sockets, close both servers; resolve when the port is free.

**`server.js`** (`npm start`, T21): port from `process.env.PORT`, default 3000 (`0` means any free port); level `levels/playground.json` found from this file's location (**P3**: chosen by `LEVEL`, §17). After listening, print:

```
Listening on port 3000
On this computer:  http://localhost:3000/
Other computers on the same network:
  http://192.168.1.23:3000/
```

If there are no LAN addresses, print a line saying no network was found. If the port is busy, print a plain sentence that says so and set exit code 1.

## §13 LAN player page (T22)

**`createNetClient({WebSocketImpl, url, handlers})`** → `{ sendInput(input), sendReset(), ping(id), close() }`
- Use `socket.addEventListener` for `open`, `message`, `close`, `error`.
- On open send `hello`. Every send is dropped unless `socket.readyState === 1`.
- Messages: parse `event.data`; ignore bad JSON, non-objects and unknown types. Call `handlers.onWelcome / onState / onFull / onPong / onError` with the message, and `handlers.onClose()` on close. Any handler may be missing.

**`startLan({window, canvas, hud, WebSocketImpl, url})`** → `{ stop() }`
- Uses from `window`: the same as §8, plus `setInterval`, `clearInterval`, `performance.now()`.
- Keyboard with `LAN_BINDINGS`. On each `keydown`/`keyup`, if `keyboard.current().me` differs from what was last sent, send it. (No latch needed here: a tap sends two messages, and the host latches them.) After `welcome`, send held keys if any.
- `preventDefault()` for bound keys and `RESET_KEY`. `RESET_KEY` keydown (not repeat) → `sendReset()`. **P3 replaces this with hold-to-reset (§17).**
- Blur / hidden → `releaseAll()`, send the change.
- Frame loop: if a level and a state exist, `render(ctx, level, latestState, {you})`; update `hud.textContent`.
- Every 1000 ms (`window.setInterval`): `ping(window.performance.now())`. On `pong`: `delay = Math.round(now - id)`.
- HUD text (also update it at once when a message arrives):

| Situation | Text must contain |
|---|---|
| before welcome | `Connecting` |
| playing | `You are c2`, `players 2` and, once measured, `delay 30 ms` |
| `full` | `Game is full` (keep it after the close) |
| version error | `reload` (keep it after the close) |
| connection lost | `Disconnected — reload to rejoin` |

- `stop()`: close the socket, cancel the frame, clear the interval, remove every listener.

---

# Stage P3a: a level with a goal

Design source: `docs/DESIGN.md` §5.2–§5.4 and decisions LC-D012–LC-D017. Everything in §1–§13 still holds unless a line below says **replaces**.

## §14 Level v2, falls and returns (T25–T27)

### §14.1 New level fields (T25)

All three are optional. `parseLevel` copies them when present and **adds nothing** when they are missing, so a P2 level parses to exactly the same object as before. Code reads a missing `bottom` as `"ground"` and a missing `key` / `door` as none.

| Field | Rule | `LevelError` message contains |
|---|---|---|
| `bottom` | `"ground"` or `"open"` | `bottom` |
| `key` | `{x, y, w, h}`: integers, `w` and `h` above 0, inside `0..width` × `0..height`, overlaps no solid and no platform at `from` | `key` |
| `door` | same rules as `key` | `door` |
| key and door | both or neither: a key without a door, or a door without a key | the missing one's name |
| `bottom: "open"` | every spawn (100×100) needs a solid **below** it: some solid with `overlapX > 0` and `solid.y >= spawn.y + CHAR_H` | `spawn` |

The key and the door may overlap boxes, plates, spawns and each other. They are not solid.

### §14.2 World fields and ids (T25)

| Function | P3 behaviour |
|---|---|
| `createWorld` | adds `out: []`, `key: {x, y, w, h, carrier: null}` (a copy of the level's key) or `null`, `finished: false` |
| `snapshot` | adds `out: [{id, kind, back, x}]` (copies), `key: {x, y, w, h, carrier}` or `null`, `finished: world.finished !== false` |
| `allCharIds(world)` | **new export of `sim.js`**: ids of characters in play **and** out, sorted by number |
| `addCharacter` | also throws if the id is in `out` |
| `removeCharacter` | removes the id from `chars` **or** `out`; `true` if it was in either. If it carried the key, the key has no carrier at once (§15.1) |
| `resetWorld` | a new world with the ids from `allCharIds`. So `out` is empty, the key has no carrier and `finished` is `false` |

### §14.3 Falls (step 6b, first) (T26)

- `bottom: "ground"` (or missing): nothing ever falls. The bottom edge is ground (§6.2).
- `bottom: "open"`: during steps 2–6 the bottom edge **still** stops bodies like any edge, so no body ever leaves the world. Then in step 6b, every body with `y + h === level.height` falls out: characters first in list order, then boxes in list order. Each is removed from `chars` / `boxes` and appended to `out` as `{id, kind: "char", back: tick + FALL_RETURN_TICKS, x}` or `{id, kind: "box", back: tick + BOX_RETURN_TICKS, x}`, where `x` is the column it fell down (both constants are 0: D8).
- If anything fell, recompute `grounded` and `pressed` before going on.
- A body in `out` takes no part in anything: it does not block, support, push, ride or press plates, and the inputs for an out character are ignored. Riders of a body that fell just fall (gravity, §6.2).

### §14.4 Returns (step 1b) (T27)

Go through `out` in list order. For each entry with `back <= tick`:

| Kind | Rule |
|---|---|
| `char` | The top of the column it fell down: the entry's `x`, `y = 0`, still falling. That place must not overlap a solid, platform, box or character. Found: a fresh character there (`vy 0`, `jumpWasDown false`, `coyote 0`, `buffer 0`), `chars` kept sorted, entry removed; gravity then acts in step 2 of the same tick. Not found: the entry stays; try again next tick. A returned character does **not** go to a spawn: only `addCharacter` and `resetWorld` place characters at spawns (§5) |
| `box` | Its own rect from `level.boxes`. If that rect overlaps no solid, platform, box or character: the box is back there with `vy 0`, `boxes` kept in level order, entry removed. Else the entry stays and waits |

Put the placement code in **one** place (`world.js`): `placeAtSpawn` for `addCharacter`, `placeAtTop` for returns. A jump key held while a character returns counts as a new press, as for any new character.

## §15 Key, door and finishing (T28–T29)

### §15.1 Key (step 6b, after falls) (T28)

1. No key in the level: nothing happens.
2. If the key has a carrier and no character in `chars` has that id (it fell or left), `carrier = null`.
3. If the key has no carrier: the first character in `chars` (lowest id number) whose rect `overlaps` the key's rect collects it: `carrier = <its id>`. Touching edges do not count.

The key's `x, y, w, h` never change: they are its home. Being carried is shown by drawing it above the carrier (§16). The key is not solid: it never blocks, supports, pushes or presses anything. There is **no passing**: the carrier keeps the key until it falls, is removed, or the level resets.

### §15.2 Finish (step 6b, last) (T29)

- If `finished` is not `false`, it stays as it is (until `resetWorld`).
- Else `finished = tick` when **all** of these hold: the level has a key, the key has a carrier, no `out` entry has kind `char`, and **every** character in `chars` `overlaps` the level's door.
- Finishing changes nothing else. The physics keeps running; players may keep playing.

## §16 Drawing the level (T30)

Additions to `render` (§8). Everything in §8 still holds.

| Item | Rule |
|---|---|
| Order | (1) background, (2) solids, (3) platforms, (4) plates, **(4b) door**, (5) boxes, (6) characters, **(7) key**, then texts |
| Door | if `level.door` exists: one `fillRect` with its scaled rect |
| Key | if `state.key` is not `null`: one `fillRect`. No carrier (or a carrier not in `state.chars`): its scaled home rect. Carried: the scaled rect `{x: c.x + Math.floor((c.w - key.w) / 2), y: c.y - key.h, w: key.w, h: key.h}` where `c` is the carrier in `state.chars` |
| Colours | the key's `fillStyle` differs from the door's |
| Out characters | they are not in `state.chars`, so they are not drawn and never get the YOU mark |
| Finished | if `state.finished` is `true`: a `fillText` whose text contains `Level complete` |
| Old states | a state without `key`, `out` or `finished` (P2) draws exactly as before |

`public/local.html` (ready-made, updated by the kit) loads `/levels/<name>.json`, where `<name>` comes from `?level=<name>` if it matches `^[A-Za-z0-9_-]+$`, else `playground`. `startLocal` itself does not change.

## §17 The level over LAN (T31)

| Item | Rule |
|---|---|
| Protocol | `PROTOCOL_VERSION` is 2. `welcome.v` is `PROTOCOL_VERSION`. `state` is the snapshot (now with `out`, `key`, `finished`) plus `players` |
| Session (amends §10) | "Existing characters" means `allCharIds(world)`: in play or out. `join` may take an unowned **out** character (it comes back at once, at the top of its own column). The `maxCharacters` check in `join`, the `minCharacters` check in `leave`, and the choice of a new `cN` all count `allCharIds` |
| `server.js` (amends §12) | Level name from `process.env.LEVEL`, default `playground`. It must match `^[A-Za-z0-9_-]+$` and `levels/<name>.json` must exist; otherwise print one plain sentence containing the word `level` and the name given, set exit code 1, and do not listen. After listening, the printed lines also include `Level: <name>` |
| Reset (**replaces** the R row of §13) | `RESET_KEY` keydown (not repeat) starts a **hold** at `window.performance.now()`. `keyup` of `RESET_KEY`, `blur`, or the page becoming hidden cancels it. In each frame: if a hold is running, has lasted at least `RESET_HOLD_MS`, and has not sent yet, call `sendReset()` once. Another reset needs a new press. `preventDefault()` for `RESET_KEY` as before |
| HUD (adds to §13) | while a hold runs and has not sent: contains `Keep holding R`. `state.finished`: contains `Level complete`. There is no fall text: a fallen character is out for one tick, so the HUD never names it (D8) |

The local page keeps R as an instant reset (§8): it is one keyboard, so a stray R hurts nobody else.
