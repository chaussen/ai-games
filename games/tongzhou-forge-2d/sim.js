// 同舟 · Glyph Isles 2D — the simulation of the side-view greybox. Pure logic: no DOM, no sockets,
// no timers, no Math.random, so the tests can step it as fast as they like and the same inputs
// always give the same isle. The page runs it locally (one player for the greybox); a server can
// run the same file later for the crew.
//
// World: x right, y UP, one map cell = 1 unit. Bodies are boxes: x is the centre, y the bottom.
// Everything moves one axis at a time against tiles and resting stones.
//
// The grammar is the 3D game's (games/tongzhou-forge, docs/forge/DESIGN.md), in page axes:
//   ⿰ beside  = two stones resting side by side on the same level, touching or nearly; left first
//   ⿱ on top  = a stone resting on another stone (support, never mere height); top first
// Every place where strict grammar meets relaxed play is a knob in FORGE, QI or ASSIST, grouped
// into the profiles relaxed / standard / strict (FG-D003). An isle picks a profile with `strict`;
// it never carries numbers of its own.
(function (root) {
  'use strict';
  const RU = (typeof module !== 'undefined' && module.exports) ? require('./rules.js') : root.WRules;
  const IS = (typeof module !== 'undefined' && module.exports) ? require('./isles.js') : root.WIsles;

  // ---------- body and movement constants (not knobs: they define the world's scale) ----------
  const G = 34;                       // gravity, units / s^2
  const PW = 0.3, PH = 1.2;           // player half-width, height
  const SW = 0.45, SH = 0.9;          // stone half-width, height (a stone is 0.9 x 0.9)
  const RUN = 4.6, CARRY_RUN = 3.8;   // walking speed, empty-handed and carrying
  const ACC_G = 42, ACC_A = 24;       // how fast you reach that speed, on the ground and in the air
  const MAX_FALL = 16;
  const JUMP_CUT = 0.5;               // letting go of JUMP early cuts the rise (small hops)
  const HOLD_Y = PH + 0.05;           // a carried stone sits on top of your head
  const PUSH = 0.55;                  // a pushed stone moves at this share of your speed
  const PUSH_DELAY = 0.2;             // lean on a stone this long before it moves (no accidental shoves)
  const TOSS_VX = 6.5, TOSS_VY = 5.5; // a throw while walking
  const WATER = 0.6;                  // feet below this: you are in the river
  const REGROW = 3.5;                 // seconds before a used-up stone grows back (regrow isles)
  const DUSK_TIME = 20;               // a dusk stone dims the isle this long (tune)
  const OFFER_T = 0.55;               // seconds an offered stone flies to the pavilion
  const PAV_R = 1.8;                  // how close to the pavilion you offer from
  const MAX_STONES = 14;
  const BLOCKED_SAY = 8;              // seconds a regrow waits on a busy spot before the isle says why
  const EPS = 1e-4;

  // ---------- knobs ----------
  // FORGE: where the grammar is read (docs/forge/DESIGN.md §2, here in page axes).
  const FORGE = {
    besideY: 0.3,                     // K3: the two bottoms differ by at most this
    besideR: [0.84, 1.3], ideal: 0.92, // K1/K2: centre distance range for ⿰, and the touching spot
    stackR: 0.55,                     // a stone rests on another only if their centres are this close
    snap: 0.15, rescue: 'off', dudCd: 0, wrongLife: Infinity,   // K4-K7 (tune)
    assist: 'label+snap', forms: true,                          // K9, K10 (client)
    dudHint: 'other', near: true,                                // FG-D017
    push: true,                       // walking into a stone pushes it along the ground
    profiles: {
      relaxed:  { besideY: 0.45, besideR: [0.8, 1.6], snap: 0.2, rescue: 'unique', wrongLife: 12 },
      standard: {},
      strict:   { besideY: 0.15, besideR: [0.88, 1.06], snap: 0, dudCd: 1.5, assist: 'none', forms: false, push: false },
    },
  };
  // QI (轻功): the second jump, which now chains (SIDE-VIEW §3.3). One leap per charge; the ground
  // gives a charge and resets the chain; touching something NEW in the air gives another.
  const QI = {
    jump: 1.65,                       // apex of a plain jump: clears one rock (1), never two
    leap: 1.9,                        // height a leap adds from wherever you are
    float: 0.22, floatG: 0.3,         // seconds of soft gravity at a leap's apex, and how soft
    chain: 6,                         // most leaps between two landings, empty-handed
    carry: 1,                         // most leaps while carrying a stone
    refill: ['wall', 'stone', 'gem', 'cloud', 'head'],   // what counts as a new source
    wallKey: 'face',                  // 'face': each wall face refills once per chain; 'band': once per
                                      // 2 units of height on a face (climb one wall); 'any': always
    kick: 5,                          // a leap off a wall pushes you away from it this fast
    cooldown: 0,                      // seconds between leaps (the 3D game had 4)
    profiles: {
      relaxed:  { leap: 2.1, chain: 8, float: 0.3, wallKey: 'band' },
      standard: {},
      strict:   { chain: 4, float: 0.12 },
    },
  };
  // ASSIST: forgiveness of the hand while moving (SIDE-VIEW §3.2). Off or small in strict.
  const ASSIST = {
    coyote: 0.1,                      // you can still jump this long after walking off an edge
    buffer: 0.12,                     // a JUMP pressed this long before landing still jumps
    nudge: 0.3,                       // a ledge this far above your feet when you hit it: you climb on
    keepOnFall: true,                 // fall in the river and you keep the stone you carry
    minJump: 0.14,                    // a jump rises at least this long before letting go cuts it
                                      // (a finger tap on glass lasts 60-100 ms: without this every
                                      // tapped jump was a 0.4 hop; found by screen-check.py)
    profiles: {
      relaxed:  { coyote: 0.14, buffer: 0.16, nudge: 0.42 },
      standard: {},
      strict:   { coyote: 0.05, buffer: 0.08, nudge: 0, keepOnFall: false, minJump: 0.08 },
    },
  };
  // CONJURE: writing a character makes its stone (docs/CONJURE.md). Each player has their own ink and their own
  // written stones (CJ2-01); `pool: 'crew'` shares one pool instead, the 3D game's rule (cap +1 per extra player).
  const CONJURE = {
    ink: 2,                           // drops a player holds at most, and starts the isle with
    regen: 15,                        // seconds for one drop to come back
    cooldown: 1,                      // seconds between two writes by one player
    own: 2,                           // written stones one player may have at once: one more fades the oldest (CJ2-07)
    pick: true,                       // "Use ... without drawing" for a chosen idea (CJ2-08)
    open: true,                       // free writing: any known character on any isle (never the goal). false: only what the isle lists or has lying on it
    pool: 'own',                      // 'own' (per player) or 'crew' (one shared pool)
    profiles: {
      relaxed:  { ink: 3, regen: 10, cooldown: 0.5, own: 3 },
      standard: {},
      strict:   { ink: 1, regen: 25, cooldown: 2, own: 1, pick: false },
    },
  };
  // BODY: players are bodies (docs/CO-OP.md). They block each other, shove each other along the ground, stand
  // on each other's heads (or on the stone a friend carries) and ride along. With one player none of this
  // happens, so solo play is exactly as before.
  const BODY = {
    solid: true,                      // false: players pass through each other (the rule before CO-OP)
    shove: 0.5,                       // walking into a friend on the ground moves them at this share of your speed (0: a wall)
    shoveDelay: 0.12,                 // lean this long before they move (a brush is not a shove)
    slip: 1.0,                        // lean on a friend this long and you slip past them (no soft-lock in a corridor; 0: never)
    ride: true,                       // standing on a friend, you move with them
    part: 1.5,                        // two friends overlapping (a respawn, a slip that stopped) drift apart this fast
    knock: 'off',                     // a thrown stone that hits a friend: 'off' passes through, 'push' knocks them
                                      // back, 'loose' also knocks what they carry out of their hands (CO-06)
    knockV: 5,                        // how hard a knock throws them
    profiles: {
      relaxed:  { slip: 0.6 },
      standard: {},
      strict:   { slip: 1.5 },
    },
  };
  // ---- the upgrade's knobs (docs/upgrade/RULES-SPEC.md §8). An isle never carries numbers of its own.
  // REACT (R1-R3): a delivery starts a reaction that plays for `dur` seconds before it takes effect. `mode: 'legacy'` is the old
  // passive rule (a stone of the right element near a wall removes it), kept only so a regression can be bisected.
  const REACT = {
    mode: 'new', dur: 0.8, wind: 0.4,   // wind: the verb's wind-up before the reaction proper (the stone stays in hand)
    profiles: { relaxed: { dur: 1.0 }, standard: {}, strict: { dur: 0.6 } },
  };
  // VERB (R1): the GRAB button names the act (泼 点 照 砍) when a carried agent faces a target in reach.
  const VERB = {
    on: true,
    profiles: { relaxed: {}, standard: {}, strict: { on: false } },
  };
  // BEAR (R4): only bearing glyphs hold you above one stone-height. 'slide': landing on an inert stone above ground level
  // slides you off. 'solid' is the old behaviour (every stone is a step), for A/B and regression.
  const BEAR = {
    inert: 'slide', slide: 3, slideT: 0.25, stackMax: 3,
    profiles: { relaxed: { stackMax: 4 }, standard: {}, strict: { stackMax: 2 } },
  };
  // HINT (R5): the socket mark glows when you carry a glyph that builds there (the renderer reads World.hint).
  const HINT = {
    mode: 'glow', radius: 3,
    profiles: { relaxed: { mode: 'glow+arrow', radius: 4 }, standard: {}, strict: { mode: 'off' } },
  };
  // LIFT (R6): a 云 stone, stood on, carries you up for `t` seconds (to `max` cells), then drifts down and disperses.
  const LIFT = {
    speed: 2.2, t: 4, max: 6, down: 1.0,
    profiles: { relaxed: { t: 5 }, standard: {}, strict: { t: 3 } },
  };
  // GUST (R6): a 风 stone, or a vent V beside one, makes an updraft column `h` cells high that lifts at `up` u/s^2 (it replaces gravity).
  const GUST = {
    t: 5, up: 22, h: 4, vmax: 5,
    profiles: { relaxed: { t: 7 }, standard: {}, strict: { t: 4 } },
  };
  const CRACK = { window: 6, profiles: { relaxed: { window: 9 }, standard: {}, strict: { window: 4 } } };   // 火 then 水 on a boulder
  const STEAM = { t: 3, profiles: { relaxed: { t: 4 }, standard: {}, strict: { t: 2 } } };                  // 水 on embers
  const ROOT = { t: 5, profiles: { relaxed: { t: 4 }, standard: {}, strict: { t: 6 } } };                   // 木 set at a boulder's foot
  const SOCKET = { reach: 1.5, profiles: { relaxed: { reach: 1.8 }, standard: {}, strict: { reach: 1.2 } } };
  const CLIFF = { min: 3, profiles: { relaxed: {}, standard: {}, strict: {} } };
  // CURRENT (W): a stream moves loose stones (not 石) and nudges players
  const CURRENT = { stone: 1.6, body: 1.4, profiles: { relaxed: { body: 1.0 }, standard: {}, strict: { body: 1.8 } } };
  const KNOCKS = ['off', 'push', 'loose'];
  const PROFILE = 'standard';
  const PROFILES = ['relaxed', 'standard', 'strict'];
  function pick(T, name) {
    const o = Object.assign({}, T, T.profiles[name] || T.profiles[PROFILE]);
    delete o.profiles;
    return Object.freeze(o);
  }
  // The knobs of one profile. An unknown name falls back to the default.
  function knobs(name) {
    const p = PROFILES.includes(name) ? name : PROFILE;
    return {
      profile: p, fz: pick(FORGE, p), qi: pick(QI, p), as: pick(ASSIST, p), cj: pick(CONJURE, p), bd: pick(BODY, p),
      rx: pick(REACT, p), vb: pick(VERB, p), br: pick(BEAR, p), ht: pick(HINT, p), lf: pick(LIFT, p), gs: pick(GUST, p),
      ck: pick(CRACK, p), sm: pick(STEAM, p), rt: pick(ROOT, p), sk: pick(SOCKET, p), cf: pick(CLIFF, p), cu: pick(CURRENT, p),
    };
  }

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sgn = v => v < 0 ? -1 : 1;
  const leapV = h => Math.sqrt(2 * G * h);
  // a player (a stone has a numeric id and no input)
  const isBody = r => !!r && r.in !== undefined;
  // a plain copy of snapshot values (arrays and objects of numbers, strings, booleans)
  const copy = v => v === null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(copy) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));

  // ---------- the classifier (page axes) ----------
  // relate(a, b, fz): the placement of two resting stones, or null.
  //   ⿱ when one rests on the other (support), the top stone first.
  //   ⿰ when both rest on the same level and their centres are besideR apart: the left one first.
  // err 0 is the ideal spot, 1 the edge of the tolerance. Pure.
  function relate(a, b, fz) {
    if (!a || !b || a === b) return null;
    const top = a.support === b ? a : b.support === a ? b : null;
    if (top) {
      const bot = top === a ? b : a;
      return { op: '⿱', first: top, second: bot, err: Math.abs(top.x - bot.x) / fz.stackR };
    }
    const dx = b.x - a.x, dy = b.y - a.y, ad = Math.abs(dx), [r0, r1] = fz.besideR;
    if (Math.abs(dy) > fz.besideY || ad < r0 || ad > r1) return null;
    const er = ad >= fz.ideal ? (ad - fz.ideal) / Math.max(1e-9, r1 - fz.ideal) : (fz.ideal - ad) / Math.max(1e-9, fz.ideal - r0);
    const err = Math.hypot(er, dy / fz.besideY) / Math.SQRT2;
    return dx >= 0 ? { op: '⿰', first: a, second: b, err } : { op: '⿰', first: b, second: a, err };
  }
  // The relation k should forge through: ⿱ first, then the smallest err, then the lowest id.
  function bestRelation(k, others, fz) {
    let best = null, bestP = null;
    for (const o of others) {
      const rel = relate(k, o, fz);
      if (!rel) continue;
      let better;
      if (!best) better = true;
      else if ((rel.op === '⿱') !== (best.op === '⿱')) better = rel.op === '⿱';
      else if (rel.err !== best.err) better = rel.err < best.err;
      else better = o.id < bestP.id;
      if (better) { best = rel; bestP = o; }
    }
    if (best) best.partner = bestP;
    return best;
  }

  const STATIC = { kind: 'tile' };
  // the map character of each kind of wall, and which walls hurt to touch (shade only blocks)
  const WALL_OF = RU.WALL_OF;
  const HURTS = { T: 'thorn', F: 'flame' };
  const SOLID = new Set(['#', 'T', 'F', 'S', 'b', '=', 'C', 'R', 'D', 'M', 'w', 'e']);
  const BUILDING = ['trunk', 'ramp', 'peak'];     // builds that need a cliff socket

  class World {
    constructor(isles) {
      this.isles = isles || IS.ISLES;
      this.players = new Map();
      this.profileOverride = null;
      this.knockOverride = null;
      this.bearOverride = null;
      this.cellsV = 0;
      this.load(0);
    }

    // ---------- loading ----------
    load(i) {
      this.index = ((i % this.isles.length) + this.isles.length) % this.isles.length;
      const L = this.L = this.isles[this.index];
      const g = IS.parse(L);
      this.w = g.w; this.h = g.h; this.cells = g.cells;
      this.cellsV++;
      this.useKnobs();
      this.events = [];
      this.time = 0; this.clock = 0; this.started = false;
      this.phase = 'play'; this.result = null;
      this.dusk = 0;
      this.cool = new Map();
      this.stones = []; this.nextId = 1;
      this.springs = [];
      this.bridges = [];
      this.burnt = [];
      this.reacts = []; this.nextReact = 1;       // R2: reactions in progress (telegraph, then consequence)
      this.built = []; this.nextBuild = 1;        // R5: structures grown at sockets { id, build, ch, cells, trunk?, t }
      this.steams = [];                           // 水 on embers: [{ x0, x1, y0, y1, t }] cells that do not hurt for a while
      this.gusts = []; this.nextGust = 1;         // R6: 风 updraft columns { id, x, y, t }
      this.wantTree = this.treeOf(L.want);
      this.hedges = this.findHedges();
      this.sockets = this.findSockets();
      this.flow = L.flow || -1;                   // which way a current W carries loose stones
      this.pav = { x: L.pavilion, y: this.groundTop(L.pavilion, this.h) };
      this.gems = (L.gems || []).map(([x, y]) => ({ x, y, got: false }));
      this.glow = (L.glow || []).map(([x, y]) => ({ x, y, got: false, glow: true }));
      this.clouds = [];                           // R6: retired. Loose clouds are gone (云 lifts and 风 gusts replace them); the looks still read the array
      for (const [ch, x] of L.stones) {
        const y = this.groundTop(x, this.h);
        const sp = { ch, x, y, stone: null, wait: 0 };
        sp.stone = this.addStone(ch, x, y, sp);
        sp.stone.grounded = true;
        this.springs.push(sp);
      }
      for (const p of this.players.values()) { this.spawn(p); this.refillInk(p); }
      this.crewInk = this.inkMax();
      this.ev('isle', { i: this.index, id: L.id, profile: this.k.profile });
    }

    // every piece on some recipe path to `want` (FG-D015: "wrong" means outside this tree)
    treeOf(ch) {
      const out = new Set();
      const walk = c => { for (const r of RU.RECIPE_LIST) if (r[3] === c) for (const part of [r[1], r[2]]) if (!out.has(part)) { out.add(part); walk(part); } };
      walk(ch);
      return out;
    }

    setProfile(name) {
      this.profileOverride = PROFILES.includes(name) ? name : null;
      this.useKnobs();
      for (const p of this.players.values()) p.ink = Math.min(p.ink, this.cj.ink);
      this.crewInk = Math.min(this.crewInk, this.inkMax());
      this.ev('profile', { profile: this.k.profile });
    }

    useKnobs() {
      this.k = knobs(this.profileOverride || this.L.strict || PROFILE);
      this.fz = this.k.fz; this.qi = this.k.qi; this.as = this.k.as; this.cj = this.k.cj;
      for (const key of ['rx', 'vb', 'br', 'ht', 'lf', 'gs', 'ck', 'sm', 'rt', 'sk', 'cf', 'cu']) this[key] = this.k[key];
      this.bd = this.knockOverride ? Object.freeze(Object.assign({}, this.k.bd, { knock: this.knockOverride })) : this.k.bd;
      if (this.bearOverride) this.br = Object.freeze(Object.assign({}, this.k.br, { inert: this.bearOverride }));
    }
    // R4 A/B: 'slide' (inert stones above ground cannot hold you) or 'solid' (every stone is a step: the old rule); null = the knob
    setBearing(mode) {
      this.bearOverride = ['slide', 'solid'].includes(mode) ? mode : null;
      this.useKnobs();
      this.ev('bearing', { inert: this.br.inert });
    }
    // what a thrown stone does to a friend it hits (CO-06): a crew choice, kept across isles like the profile
    setKnock(mode) {
      this.knockOverride = KNOCKS.includes(mode) ? mode : null;
      this.useKnobs();
      this.ev('knockMode', { knock: this.bd.knock });
    }

    // ---------- tiles ----------
    cell(cx, cy) {
      if (cx < 0 || cx >= this.w) return '#';          // the isle's ends are walls
      if (cy < 0) return '~';
      if (cy >= this.h) return '.';
      return this.cells[cy][cx];
    }
    solid(cx, cy) { return SOLID.has(this.cell(cx, cy)); }
    // the top of the highest solid cell in column floor(x) at or below `below`
    groundTop(x, below) {
      const cx = Math.floor(x);
      for (let cy = Math.min(this.h - 1, Math.floor(below) - 1); cy >= 0; cy--) if (this.solid(cx, cy)) return cy + 1;
      return 0;
    }
    // Obstacles that stand until the right character is DELIVERED to them (R1): T thorns, F flames, S shade, R boulder,
    // D gate, M iron bars, L embers, W current. Each connected group of one kind is one obstacle.
    findHedges() {
      const out = [], seen = new Set();
      for (let cx = 0; cx < this.w; cx++) for (let cy = 0; cy < this.h; cy++) {
        const ch = this.cells[cy][cx];
        if (!WALL_OF[ch] || seen.has(cx + ',' + cy)) continue;
        const cells = [], stack = [[cx, cy]];
        seen.add(cx + ',' + cy);
        while (stack.length) {
          const [x, y] = stack.pop();
          cells.push([x, y]);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h || seen.has(nx + ',' + ny) || this.cells[ny][nx] !== ch) continue;
            seen.add(nx + ',' + ny); stack.push([nx, ny]);
          }
        }
        cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
        out.push({ id: 'hedge' + out.length, wall: WALL_OF[ch], ch, cells, x0: Math.min(...xs), x1: Math.max(...xs) + 1, y0: Math.min(...ys), y1: Math.max(...ys) + 1, done: false, scorch: 0, wet: 0 });
      }
      return out;
    }
    // R5: where a cliff can be answered. A socket is the standing cell at the foot of a sheer face C that is at least
    // CLIFF.min tall from there. { id, x (centre of the standing cell), y (its floor), s (the open side, -1 or 1), face (the C column), top, H }
    findSockets() {
      const out = [];
      for (let cx = 0; cx < this.w; cx++) for (let cy = 0; cy < this.h; cy++) {
        if (this.cells[cy][cx] !== 'C' || (cy > 0 && this.cells[cy - 1][cx] === 'C')) continue;
        let y1 = cy;
        while (y1 + 1 < this.h && this.cells[y1 + 1][cx] === 'C') y1++;
        for (const s of [-1, 1]) {
          const fx = cx + s;
          if (fx < 0 || fx >= this.w || this.solid(fx, y1)) continue;       // no open side at the top of the face
          const fy = this.groundTop(fx + 0.5, y1 + 1);
          if (this.cell(cx, fy) !== 'C' || y1 + 1 - fy < this.cf.min) continue;
          out.push({ id: out.length, x: fx + 0.5, y: fy, s, face: cx, top: y1 + 1, H: y1 + 1 - fy });
        }
      }
      return out;
    }

    // Boxes that block a mover inside region [x0,x1]x[y0,y1]: solid tiles, plus resting stones.
    boxes(x0, y0, x1, y1, self, withStones) {
      const out = [];
      for (let cx = Math.floor(x0); cx <= Math.floor(x1 - EPS); cx++) {
        for (let cy = Math.floor(y0); cy <= Math.floor(y1 - EPS); cy++) {
          if (this.solid(cx, cy)) out.push({ x0: cx, y0: cy, x1: cx + 1, y1: cy + 1, ref: STATIC, t: this.cell(cx, cy), cx, cy });
        }
      }
      if (withStones) for (const s of this.stones) {
        if (s === self || s.state !== 'loose' || withStones.skip && withStones.skip.has(s)) continue;
        if (withStones.restingOnly && !s.grounded) continue;
        const b = { x0: s.x - SW, y0: s.y, x1: s.x + SW, y1: s.y + SH, ref: s };
        if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1) out.push(b);
      }
      if (withStones && withStones.bodies) for (const q of withStones.bodies) {
        for (const b of this.bodyBoxes(q)) if (b.x1 > x0 && b.x0 < x1 && b.y1 > y0 && b.y0 < y1) out.push(b);
      }
      return out;
    }
    // A player as boxes others run into: the body, and the stone they carry over their head (you can stand on it)
    bodyBoxes(q) {
      const out = [{ x0: q.x - PW, y0: q.y, x1: q.x + PW, y1: q.y + PH, ref: q, body: 'body' }];
      if (q.hold) out.push({ x0: q.x - SW, y0: q.y + HOLD_Y, x1: q.x + SW, y1: q.y + HOLD_Y + SH, ref: q, body: 'held' });
      return out;
    }
    topOf(q) { return q.y + (q.hold ? HOLD_Y + SH : PH); }

    // Move a box (centre x, bottom y, half-width hw, height h) along one axis by d. Returns the
    // new position and the box it ran into, if any.
    sweep(b, hw, h, axis, d, self, withStones) {
      if (d === 0) return { v: axis === 'x' ? b.x : b.y, hit: null };
      if (axis === 'x') {
        const edge = d > 0 ? b.x + hw : b.x - hw, to = edge + d;
        const bx = this.boxes(Math.min(edge, to), b.y + EPS, Math.max(edge, to), b.y + h - EPS, self, withStones);
        let lim = to, hit = null;
        for (const o of bx) {
          if (d > 0 && o.x0 >= edge - 1e-6 && o.x0 < lim) { lim = o.x0; hit = o; }
          if (d < 0 && o.x1 <= edge + 1e-6 && o.x1 > lim) { lim = o.x1; hit = o; }
        }
        return { v: d > 0 ? lim - hw : lim + hw, hit };
      }
      const edge = d > 0 ? b.y + h : b.y, to = edge + d;
      const by = this.boxes(b.x - hw + EPS, Math.min(edge, to), b.x + hw - EPS, Math.max(edge, to), self, withStones);
      let lim = to, hit = null;
      for (const o of by) {
        if (d > 0 && o.y0 >= edge - 1e-6 && o.y0 < lim) { lim = o.y0; hit = o; }
        if (d < 0 && o.y1 <= edge + 1e-6 && o.y1 > lim) { lim = o.y1; hit = o; }
      }
      return { v: d > 0 ? lim - h : lim, hit };
    }
    overlaps(x, y, hw, h, self, withStones) {
      return this.boxes(x - hw + EPS, y + EPS, x + hw - EPS, y + h - EPS, self, withStones).length > 0;
    }

    // ---------- players ----------
    addPlayer(id, name) {
      const p = {
        id, name: name || id, x: 0, y: 0, vx: 0, vy: 0, face: -1, grounded: false, support: null,
        in: { x: 0, jump: false }, jb: 0, grab: false, coyote: 0, jumping: false,
        hold: null, qi: 1, chain: 0, src: new Set(), leapt: false, apex: 0, kick: 0, cd: 0, stun: 0,
        safe: [0, 0], wall: 0, gems: 0, lean: 0,
        ink: 0, wcd: 0, wrote: [], slot: 0,
        x0: 0, y0: 0, slip: [], bump: 0, bumpOn: null, slide: null,
      };
      // the player's colour on the isle (1-4, WInk.PLAYERS): the lowest one free
      const used = new Set([...this.players.values()].map(o => o.slot));
      for (let s = 1; s <= 4 && !p.slot; s++) if (!used.has(s)) p.slot = s;
      p.slot = p.slot || 1 + (this.players.size % 4);
      this.players.set(id, p);
      this.spawn(p);
      this.refillInk(p);
      if (this.cj.pool === 'crew') this.crewInk = Math.min(this.inkMax(), (this.crewInk || 0) + 1);
      return p;
    }
    removePlayer(id) {
      const p = this.players.get(id);
      if (p && p.hold) this.dropHeld(p);
      this.players.delete(id);
      // whoever stood on them now stands on air
      for (const q of this.players.values()) if (q.support === p) { q.support = null; q.grounded = false; }
    }
    spawn(p) {
      const n = [...this.players.keys()].indexOf(p.id);
      p.x = this.L.spawn + (n > 0 ? (n % 2 ? -0.7 : 0.7) * Math.ceil(n / 2) : 0);
      p.y = this.groundTop(p.x, this.h); p.vx = p.vy = 0; p.grounded = true; p.support = STATIC;
      p.hold = null; p.qi = 1; p.chain = 0; p.src.clear(); p.leapt = false; p.stun = 0;
      p.safe = [p.x, p.y]; p.face = -1; p.x0 = p.x; p.y0 = p.y; p.slip = []; p.bump = 0; p.bumpOn = null; p.slide = null;
    }
    // x in [-1, 1]; jump is whether the button is held (for jump height)
    setInput(id, x, jump) {
      const p = this.players.get(id);
      if (!p) return;
      p.in.x = clamp(+x || 0, -1, 1);
      p.in.jump = !!jump;
      if (Math.abs(p.in.x) > 0.15 && !this.started) { this.started = true; this.ev('start', {}); }
    }
    press(id, what) {
      const p = this.players.get(id);
      if (!p) return;
      if (what === 'jump') { p.jb = this.as.buffer + 1e-6; p.in.jump = true; }
      if (what === 'grab') p.grab = true;
    }

    ev(t, d) { this.events.push(Object.assign({ t }, d)); }
    drain() { const e = this.events; this.events = []; return e; }

    // ---------- the step ----------
    step(dt) {
      this.clock += dt;
      if (this.started && this.phase === 'play') this.time += dt;
      // carriers before the friends on their heads, so a rider moves with where the carrier is now
      const ps = [...this.players.values()];
      for (const p of ps) { p.x0 = p.x; p.y0 = p.y; }
      if (ps.length > 1) { const d = new Map(ps.map(p => [p, this.depth(p)])); ps.sort((a, b) => d.get(a) - d.get(b)); }
      for (const p of ps) this.stepPlayer(p, dt);
      if (ps.length > 1) this.stepBodies(dt);
      const order = this.stones.filter(s => s.state !== 'gone').sort((a, b) => a.y - b.y || a.id - b.id);
      for (const k of order) this.stepStone(k, dt);
      this.stepFusion();
      this.stepWalls(dt);
      this.stepCells(dt);
      this.stepLifts(dt);
      this.stepGusts(dt);
      this.stepWrong(dt);
      this.stepSprings(dt);
      this.stepGems();
      if (this.dusk > 0) { this.dusk -= dt; if (this.dusk <= 0) this.setDusk(0); }
      this.stepInk(dt);
      if (this.phase === 'play') this.checkWin();
    }

    // Touching a source in the air gives a charge back, but only when you need one (a source is not
    // used up by brushing it before you leapt) and only once per chain for each source.
    refill(p, key, kind) {
      if (!this.qi.refill.includes(kind) || p.grounded || p.qi > 0 || p.src.has(key)) return false;
      if (!(kind === 'wall' && this.qi.wallKey === 'any')) p.src.add(key);
      p.qi = 1;
      this.ev('refill', { id: p.id, src: kind });
      return true;
    }

    // ---------- bodies (docs/CO-OP.md) ----------
    // how many friends p stands on, one on another's head
    depth(p) {
      let n = 0;
      for (let r = p.support; isBody(r) && n < 8; r = r.support) n++;
      return n;
    }
    // q stands on p, directly or on someone who does
    ridesOn(q, p) {
      let n = 0;
      for (let r = q.support; isBody(r) && n < 8; r = r.support, n++) if (r === p) return true;
      return false;
    }
    // p's body overlaps q's (body or carried stone): they do not block each other until they are apart
    bodyOverlap(p, q) {
      for (const b of this.bodyBoxes(q)) if (p.x + PW > b.x0 + 0.02 && p.x - PW < b.x1 - 0.02 && p.y + PH > b.y0 + 0.02 && p.y < b.y1 - 0.02) return true;
      return false;
    }
    // the friends p runs into this step: not p, not anyone standing on p, not someone p is slipping past or
    // already overlaps (a respawn on a friend, a slip that stopped half way), and not `also`
    bodiesFor(p, also) {
      if (!this.bd.solid || this.players.size < 2) return null;
      const out = [];
      for (const q of this.players.values()) {
        if (q === p || q === also || p.slip.includes(q.id) || q.slip.includes(p.id) || this.ridesOn(q, p) || this.bodyOverlap(p, q)) continue;
        out.push(q);
      }
      return out;
    }
    // after everyone moved: slips end once apart; friends who overlap drift apart (never through rock)
    stepBodies(dt) {
      const ps = [...this.players.values()];
      for (const p of ps) if (p.slip.length) p.slip = p.slip.filter(id => { const q = this.players.get(id); return q && this.bodyOverlap(p, q); });
      if (!this.bd.solid || !(this.bd.part > 0)) return;
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const p = ps[i], q = ps[j];
        if (p.slip.includes(q.id) || q.slip.includes(p.id) || this.ridesOn(p, q) || this.ridesOn(q, p)) continue;
        if (Math.abs(p.x - q.x) >= 2 * PW - 0.02 || Math.min(p.y, q.y) + PH - Math.max(p.y, q.y) < 0.3) continue;
        const s = p.x < q.x || (p.x === q.x && i < j) ? -1 : 1, d = this.bd.part * dt;
        p.x = this.sweep(p, PW, PH, 'x', s * d, null, { restingOnly: true }).v;
        q.x = this.sweep(q, PW, PH, 'x', -s * d, null, { restingOnly: true }).v;
      }
    }
    // standing on a friend: move with them (they stepped first this step)
    ride(p) {
      const q = p.support;
      if (!this.players.has(q.id) || q === p) { p.support = null; p.grounded = false; return; }
      if (!this.bd.ride) return;
      const ddx = q.x - q.x0, bodies = this.bodiesFor(p, q);
      if (ddx) p.x = this.sweep(p, PW, PH, 'x', ddx, null, { restingOnly: true, bodies }).v;
      const top = this.topOf(q);
      if (p.grounded && Math.abs(p.x - q.x) < PW + (q.hold ? SW : PW) && top !== p.y) {
        p.y = this.sweep(p, PW, PH, 'y', top - p.y, null, { restingOnly: true, bodies }).v;
      }
    }

    stepPlayer(p, dt) {
      if (isBody(p.support)) this.ride(p);
      const carrying = !!p.hold;
      if (p.slide && (p.slide.t -= dt) <= 0) p.slide = null;
      const ix = p.stun > 0 ? 0 : p.slide ? p.slide.dir : p.in.x;
      if (Math.abs(ix) > 0.2) p.face = sgn(ix);
      const top = p.slide ? this.br.slide : carrying ? CARRY_RUN : RUN;
      const acc = p.slide ? 60 : p.grounded ? ACC_G : p.kick > 0 ? 4 : ACC_A;
      const want = ix * top;
      p.vx += clamp(want - p.vx, -acc * dt, acc * dt);
      for (const t of ['jb', 'kick', 'cd', 'stun']) if (p[t] > 0) p[t] -= dt;
      if (!p.grounded && p.coyote > 0) p.coyote -= dt;

      // jump, then 轻功
      if (p.jb > 0 && p.stun <= 0) {
        if (p.grounded || p.coyote > 0) {
          p.vy = leapV(this.qi.jump); p.grounded = false; p.coyote = 0; p.jb = 0; p.jumping = true; p.jumpT = 0; p.support = null;
          this.ev('jump', { id: p.id });
        } else if (p.qi > 0 && p.cd <= 0 && p.chain < (carrying ? this.qi.carry : this.qi.chain)) {
          p.vy = leapV(this.qi.leap); p.jb = 0; p.jumping = false; p.leapt = true; p.apex = this.qi.float;
          p.qi = 0; p.chain++; p.cd = this.qi.cooldown;
          // off a wall: pushing into it climbs straight up it; anything else kicks you away from it
          if (p.wall && Math.sign(ix) !== p.wall) { p.vx = -p.wall * this.qi.kick; p.kick = 0.16; p.face = -p.wall; }
          this.ev('leap', { id: p.id, chain: p.chain, kick: !!p.wall });
        }
      }
      if (p.jumping) p.jumpT += dt;
      if (p.jumping && !p.in.jump && p.vy > 0 && p.jumpT >= this.as.minJump) { p.vy *= JUMP_CUT; p.jumping = false; }

      // GRAB
      if (p.grab) { p.grab = false; this.act(p); }

      // horizontal
      const dx = p.vx * dt;
      const skip = this.inside(p), bodies = this.bodiesFor(p);
      const sx = this.sweep(p, PW, PH, 'x', dx, null, { skip, restingOnly: true, bodies });
      if (!(sx.hit && sx.hit.body)) { p.bump = 0; p.bumpOn = null; }
      if (sx.hit) {
        const o = sx.hit;
        let done = false;
        // a friend: shove them along the ground, unless they push back; lean long enough and slip past
        if (o.body) {
          const q = o.ref, dir = sgn(dx), bd = this.bd;
          // a friend's head just above your feet: you climb on, as onto a ledge (ASSIST.nudge; a tapped hop
          // rises 1.17 and a friend is 1.2 tall)
          if (!p.grounded && p.vy <= 1 && this.as.nudge > 0) {
            const rise = o.y1 - p.y;
            if (rise > 0 && rise <= this.as.nudge && !this.overlaps(p.x + dx, o.y1, PW, PH, null, { skip, restingOnly: true, bodies })) {
              p.x += dx; p.y = o.y1; p.vy = 0; done = true;
              this.ev('nudge', { id: p.id });
            }
          }
          if (!done && p.bumpOn !== q.id) { p.bumpOn = q.id; p.bump = 0; if (Math.abs(p.vx) > 2) this.ev('bump', { id: p.id, other: q.id }); }
          if (!done) p.bump += dt;
          const back = q.stun <= 0 && q.in.x * dir < -0.2;
          if (!done && o.body === 'body' && bd.shove > 0 && p.grounded && q.grounded && Math.abs(q.y - p.y) < 0.3 && !back && p.bump >= bd.shoveDelay) {
            q.x = this.sweep(q, PW, PH, 'x', dx * bd.shove, null, { restingOnly: true, skip: this.inside(q), bodies: this.bodiesFor(q, p) }).v;
            p.x = dir > 0 ? Math.min(p.x + dx, q.x - 2 * PW) : Math.max(p.x + dx, q.x + 2 * PW);
            done = true;
          }
          if (!done && bd.slip > 0 && p.bump >= bd.slip && !p.slip.includes(q.id)) {
            p.slip.push(q.id); p.bump = 0;
            this.ev('slip', { id: p.id, other: q.id });
          }
          if (!done) { p.x = sx.v; p.vx = Math.sign(p.vx) * Math.min(Math.abs(p.vx), 1); done = true; }
        }
        // push a resting stone along the ground
        if (!done && this.fz.push && o.ref !== STATIC && p.grounded && !carrying && Math.abs(o.ref.y - p.y) < 0.2 && !this.stoneOn(o.ref) && (p.lean += dt) >= PUSH_DELAY) {
          const s = o.ref, want = dx * PUSH;
          const m = this.sweep(s, SW, SH, 'x', want, s, { restingOnly: true });
          if (Math.abs(m.v - s.x) > 1e-5) { s.x = m.v; s.pushed = true; s.pushT = 0.12; s.placer = p.id; s.from = [s.x, s.y]; }
          p.x = sgn(dx) > 0 ? s.x - SW - PW : s.x + SW + PW;
          done = true;
        }
        // climb onto a ledge that is only just above the feet (ASSIST.nudge)
        if (!done && !p.grounded && p.vy <= 1 && this.as.nudge > 0) {
          const ty = o.y1, rise = ty - p.y;
          if (rise > 0 && rise <= this.as.nudge && !this.overlaps(p.x + dx, ty, PW, PH, null, { skip, restingOnly: true })) {
            p.x += dx; p.y = ty; p.vy = 0; done = true;
            this.ev('nudge', { id: p.id });
          }
        }
        if (!done) { p.x = sx.v; p.vx = Math.sign(p.vx) * Math.min(Math.abs(p.vx), 1); }
        if (o.ref === STATIC) p.lean = 0;
        if (HURTS[o.t] && !this.cellReacting(o.cx, o.cy)) this.ouch(p, sgn(-dx), false, HURTS[o.t]);
      } else { p.x = sx.v; p.lean = 0; }

      // wall contact (for the wall kick and the refill)
      p.wall = 0;
      if (!p.grounded) {
        for (const side of [-1, 1]) {
          const bx = this.boxes(side > 0 ? p.x + PW : p.x - PW - 0.06, p.y + 0.2, side > 0 ? p.x + PW + 0.06 : p.x - PW, p.y + PH - 0.1, null, { skip, restingOnly: true, bodies });
          const wall = bx.find(b => b.t === '#' || b.t === 'b' || b.t === '=' || b.t === 'C' || b.t === 'w' || b.t === 'e' || b.t === 'R' || b.t === 'D' || b.t === 'M' || b.ref !== STATIC);
          if (wall) {
            p.wall = side;
            if (wall.body) this.refill(p, 'p' + wall.ref.id, 'head');
            else if (wall.ref !== STATIC) this.refill(p, 's' + wall.ref.id, 'stone');
            else if (wall.t === 'C') { /* R5: a sheer face has no holds: it kicks you off but never refills 轻功 */ }
            else this.refill(p, 'w' + wall.cx + (side > 0 ? 'L' : 'R') + (this.qi.wallKey === 'band' ? ':' + Math.floor(p.y / 2) : ''), 'wall');
          }
        }
      }

      // vertical
      let g = G;
      if (p.leapt && p.apex > 0 && p.vy < 2.5) { g *= this.qi.floatG; p.apex -= dt; }
      if (this.inGust(p.x, p.y + PH / 2)) p.vy = Math.min(this.gs.vmax, Math.max(p.vy, -2) + this.gs.up * dt);       // R6: an updraft replaces gravity
      else p.vy = Math.max(-MAX_FALL, p.vy - g * dt);
      const was = p.grounded;
      const sy = this.sweep(p, PW, PH, 'y', p.vy * dt, null, { skip, restingOnly: true, bodies });
      p.y = sy.v;
      if (sy.hit && p.vy <= 0 && sy.hit.ref && sy.hit.ref.ch && !this.canStand(sy.hit.ref)) {
        // R4: an inert stone above ground level cannot hold you: you slide off it (never a refill, never a landing)
        const k = sy.hit.ref, again = p.slide && p.slide.on === k.id;
        const dir = again ? p.slide.dir : (Math.abs(p.x - k.x) < 0.02 ? p.face : sgn(p.x - k.x));
        if (!again) this.ev('slide', { id: p.id, s: k.id, ch: k.ch, x: p.x, y: p.y });
        p.slide = { on: k.id, dir, t: this.br.slideT };
        p.vy = 0; p.grounded = false; p.support = null; p.coyote = 0;
      } else if (sy.hit && p.vy <= 0) {
        const o = sy.hit;
        if (!was && p.vy < -6) this.ev('land', { id: p.id, v: Math.round(-p.vy) });
        p.vy = 0; p.grounded = true; p.support = o.ref; p.leapt = false; p.jumping = false;
        p.qi = 1; p.chain = 0; p.src.clear();
        if (HURTS[o.t] && !this.cellReacting(o.cx, o.cy)) this.ouch(p, sgn(p.x - (o.x0 + 0.5)) || -p.face, true, HURTS[o.t]);
        else if (o.ref === STATIC) {
          // remember safe ground: well back from any edge (a respawn on the lip of a gap with the
          // stick still held walks you straight back in; found by screen-check.py), never thorns
          const firm = dx => { const c = this.cell(Math.floor(p.x + dx), o.cy); return this.solid(Math.floor(p.x + dx), o.cy) && !WALL_OF[c] && !this.solid(Math.floor(p.x + dx), o.cy + 1); };
          if (firm(-0.7) && firm(0) && firm(0.7)) p.safe = [p.x, p.y];
        }
      } else {
        if (sy.hit && p.vy > 0) p.vy = 0;              // head bump
        if (was) p.coyote = this.as.coyote;
        p.grounded = false; p.support = null;
      }

      // the river
      if (p.y < WATER) {
        this.ev('splash', { id: p.id, x: p.x, y: 1 });
        if (p.hold && !this.as.keepOnFall) { const k = p.hold; this.dropHeld(p); this.returnStone(k, 'fell'); }
        p.x = p.safe[0]; p.y = p.safe[1]; p.vx = p.vy = 0; p.grounded = true; p.support = STATIC;
        p.qi = 1; p.chain = 0; p.src.clear(); p.leapt = false;
        this.ev('respawn', { id: p.id });
      }
      // never end a step inside rock (a bridge or a stone can appear where you are)
      for (let n = 0; n < 3 && this.overlaps(p.x, p.y, PW, PH, null, null); n++) p.y = Math.floor(p.y) + 1;
    }

    // stones the player is already overlapping do not block them (a stone set down into you)
    inside(p) {
      const s = new Set();
      for (const k of this.stones) if (k.state === 'loose' && Math.abs(k.x - p.x) < SW + PW - 0.02 && k.y < p.y + PH - 0.02 && k.y + SH > p.y + 0.02) s.add(k);
      return s;
    }
    stoneOn(s) { return this.stones.some(o => o.state === 'loose' && o.support === s); }

    ouch(p, away, top, wall) {
      p.vx = away * 5; p.vy = top ? 9 : 6.5; p.stun = 0.3; p.grounded = false; p.support = null; p.kick = 0.3;
      this.ev('ouch', { id: p.id, wall: wall || 'thorn' });
    }

    // ---------- GRAB ----------
    // What GRAB would do right now. One function serves the press and the button's label.
    // The label names the placement, never what it will make (P9).
    launch(p) {
      if (this.phase !== 'play' || p.stun > 0) return { mode: 'none', label: '' };
      if (!p.hold) {
        const k = this.reachStone(p);
        return k ? { mode: 'grab', k, label: 'GRAB ' + k.ch } : { mode: 'none', label: 'GRAB' };
      }
      const h = p.hold, fz = this.fz;
      if (h.committed) return { mode: 'none', label: '' };                 // it is in the middle of a reaction
      if (h.ch === this.L.want && Math.abs(p.x - this.pav.x) < PAV_R && Math.abs(p.y - this.pav.y) < 0.6) return { mode: 'offer', label: 'OFFER' };
      // R1: facing an obstacle this stone answers, within its reach, GRAB names the act (泼 pour, 点 light, 照 shine, 砍 chop)
      const vb = this.verbFor(p);
      if (vb) return { mode: 'verb', target: vb.m, verb: vb.verb, label: vb.verb.cn + ' ' + vb.verb.py + ' ' + vb.verb.en.toUpperCase() };
      if (!p.grounded) {
        // in the air above a stone: let go, and it drops on top of it
        let below = null;
        for (const s of this.stones) {
          if (s.state !== 'loose' || !s.grounded || Math.abs(s.x - p.x) > fz.stackR) continue;
          const top = s.y + SH;
          if (top > p.y + 0.05 || p.y - top > 5) continue;
          if (!below || top > below.y + SH) below = s;
        }
        if (below) return { mode: 'drop', on: below, x: p.x, label: 'ON TOP' };
        return { mode: 'release', label: 'DROP' };
      }
      const sup = p.support;
      if (sup && sup !== STATIC && sup.state === 'loose' && !this.stoneOn(sup)) {
        const y = sup.y + SH;
        if (!this.overlaps(sup.x, y, SW, SH, h, { restingOnly: true, skip: new Set([sup]) }) && !this.overlaps(p.x, y + SH, PW, PH, null, null)) return { mode: 'stack', on: sup, x: sup.x, y, label: 'ON TOP' };
      }
      // facing a resting stone at your level: set yours beside it, on your side
      let t = null, td = 0.75;
      for (const s of this.stones) {
        if (s.state !== 'loose' || !s.grounded || Math.abs(s.y - p.y) > 0.45) continue;
        const d = (s.x - p.x) * p.face - SW - PW;
        if (d < -0.1 || d > td) continue;
        td = d; t = s;
      }
      if (t) {
        const side = sgn(p.x - t.x), x = t.x + side * fz.ideal, y = t.y;
        if (!this.overlaps(x, y, SW, SH, h, { restingOnly: true })) return { mode: 'beside', on: t, x, y, side, label: 'BESIDE' };
      }
      if (Math.abs(p.in.x) > 0.3) return { mode: 'toss', label: 'THROW' };
      const x = p.x + p.face * (PW + SW + 0.05);
      if (!this.overlaps(x, p.y + 0.02, SW, SH, h, { restingOnly: true })) return { mode: 'place', x, y: p.y, label: 'SET DOWN' };
      return { mode: 'none', label: 'SET DOWN' };
    }

    // the stone GRAB picks up: in front of you at your level first (the top of a stack), else the
    // one you stand on
    reachStone(p) {
      let best = null, bs = Infinity;
      for (const s of this.stones) {
        if (s.state !== 'loose' || s.snap || s.committed || s === p.support || !(s.grounded || s.pushed)) continue;
        const gap = Math.abs(s.x - p.x) - SW - PW;
        if (gap > 0.55 || s.y > p.y + PH || s.y + SH < p.y - 0.2) continue;
        const facing = (s.x - p.x) * p.face >= -0.05;
        const score = gap + (facing ? 0 : 1) - s.y * 0.01;
        if (score < bs) { bs = score; best = s; }
      }
      if (!best && p.support && p.support !== STATIC && p.support.state === 'loose') best = p.support;
      // a stack: take the top stone
      while (best) { const up = this.stones.find(o => o.state === 'loose' && o.support === best); if (!up) break; best = up; }
      return best;
    }

    act(p) {
      const l = this.launch(p);
      const h = p.hold;
      switch (l.mode) {
        case 'grab': this.holdStone(p, l.k); break;
        case 'verb': this.startReact(h, l.target, this.rowFor(l.target, RU.agentOf(h.g), 'verb'), 'verb', p.id); this.ev('verb', { id: p.id, key: l.verb.key, ch: h.ch }); break;
        case 'offer':
          p.hold = null; h.holder = null; h.state = 'offer'; h.offer = { t: 0, x0: h.x, y0: h.y, by: p.id };
          this.ev('offer', { id: p.id, s: h.id, ch: h.ch });
          break;
        case 'drop':
        case 'release': {
          // the stone goes under your feet and falls; too close to the floor, it lands at once and
          // you hop up onto it
          const fy = this.floorUnder(p.x, SW, p.y, h);
          if (p.y - fy >= SH + 0.02) this.loosen(p, h, p.x, p.y - SH - 0.02, l.mode === 'drop' ? 0 : p.vx * 0.3, -2);
          else { this.loosen(p, h, p.x, fy, 0, 0); p.y = fy + SH; }
          p.vy = Math.max(p.vy, l.mode === 'drop' ? 5.5 : 4);
          h.dlv = { by: p.id, mode: 'set', at: this.clock };
          this.ev('place', { id: p.id, mode: l.mode, s: h.id, on: l.on ? l.on.id : 0 });
          break;
        }
        case 'stack':
          this.loosen(p, h, l.x, l.y, 0, 0);
          p.y = l.y + SH; p.vy = 0; p.support = h;
          h.dlv = { by: p.id, mode: 'set', at: this.clock };
          this.ev('place', { id: p.id, mode: 'stack', s: h.id, on: l.on.id });
          break;
        case 'beside': {
          this.loosen(p, h, l.x, l.y, 0, 0);
          // step back to make room; with a wall behind you, stand on the stone instead
          if (Math.abs(p.x - l.x) < SW + PW) {
            const px = l.x + l.side * (SW + PW + 0.02);
            if (!this.overlaps(px, p.y, PW, PH, null, { restingOnly: true })) p.x = px;
            else { p.y = l.y + SH; p.vy = 0; }
          }
          h.dlv = { by: p.id, mode: 'set', at: this.clock };
          this.ev('place', { id: p.id, mode: 'beside', s: h.id, on: l.on.id });
          break;
        }
        case 'toss':
          this.loosen(p, h, p.x, p.y + HOLD_Y, p.face * TOSS_VX + p.vx * 0.25, TOSS_VY);
          h.flying = true;
          h.dlv = { by: p.id, mode: 'throw', at: this.clock };
          this.ev('throw', { id: p.id, s: h.id });
          break;
        case 'place':
          this.loosen(p, h, l.x, l.y, 0, 0);
          h.dlv = { by: p.id, mode: 'set', at: this.clock };
          this.ev('place', { id: p.id, mode: 'place', s: h.id });
          break;
      }
    }

    // the top of whatever is under a box of half-width hw whose bottom is at y (rock or a resting stone)
    floorUnder(x, hw, y, self) {
      return this.sweep({ x, y }, hw, 0.01, 'y', -(y + 2), self, { restingOnly: true }).v;
    }

    holdStone(p, k) {
      k.state = 'held'; k.holder = p; k.grounded = false; k.support = null; k.snap = null; k.ready = 0;
      k.vx = k.vy = 0; k.flying = false; k.from = null; k.hit = false; k.dlv = null;
      p.hold = k;
      this.ev('grab', { id: p.id, s: k.id, ch: k.ch });
    }
    loosen(p, k, x, y, vx, vy) {
      p.hold = null;
      k.state = 'loose'; k.holder = null; k.x = x; k.y = y; k.vx = vx; k.vy = vy;
      k.grounded = false; k.support = null; k.placer = p.id; k.thrower = p; k.from = [x, y]; k.dlv = null;
    }
    dropHeld(p) {
      const k = p.hold;
      if (!k) return;
      this.loosen(p, k, p.x, p.y + 0.02, 0, 0);
    }
    returnStone(k, why) {
      const to = k.home;
      k.state = 'loose'; k.holder = null; k.x = to[0]; k.y = to[1] + 0.5; k.vx = k.vy = 0;
      k.grounded = false; k.support = null; k.flying = false; k.snap = null; k.dlv = null;
      this.ev('stoneReturn', { s: k.id, ch: k.ch, why });
    }

    // ---------- conjure: write a character, hold its stone (docs/CONJURE.md) ----------
    // What you can write here: with `open` (the default) every known character, the isle's own first so the pad
    // leads with what it is about; with open off, only the isle's `write` list or the stones lying on it. Never the goal (CJ2-03).
    writable() {
      const L = this.L, out = [];
      const add = ch => { if (ch !== L.want && RU.GLYPHS[ch] && !out.includes(ch)) out.push(ch); };
      for (const ch of L.write || L.stones.map(s => s[0])) add(ch);
      if (this.cj.open) for (const ch of Object.keys(RU.GLYPHS)) add(ch);
      return out;
    }
    inkMax() { return this.cj.pool === 'crew' ? this.cj.ink + Math.max(0, this.players.size - 1) : this.cj.ink; }
    refillInk(p) { p.ink = this.cj.ink; p.wcd = 0; p.wrote = []; }
    // the drops player `id` can spend now (their own, or the crew's)
    inkOf(id) { const p = this.players.get(id); return !p ? 0 : this.cj.pool === 'crew' ? this.crewInk : p.ink; }
    stepInk(dt) {
      const r = dt / this.cj.regen;
      if (this.cj.pool === 'crew') this.crewInk = Math.min(this.inkMax(), this.crewInk + r);
      for (const p of this.players.values()) {
        if (this.cj.pool !== 'crew') p.ink = Math.min(this.cj.ink, p.ink + r);
        if (p.wcd > 0) p.wcd -= dt;
      }
    }
    // Would a write by `id` work now? null if so, else the reason (the pad shows it before you tap).
    writeWhy(id, ch, opt) {
      const p = this.players.get(id);
      if (this.phase !== 'play') return 'phase';
      if (!p) return 'away';
      if (ch === this.L.want) return 'want';
      if (!this.writable().includes(ch)) return 'unknown';
      if (opt && opt.pick && !this.cj.pick) return 'pick';
      if (p.wcd > 0) return 'cooldown';
      if (this.inkOf(id) < 1) return 'ink';
      return null;
    }
    // Player `id` wrote `ch` (opt.pick: chose it without drawing). The stone goes into empty hands, else it
    // drops in front of you (CJ2-05). Returns { ok, why, stone, held }.
    write(id, ch, opt) {
      const why = this.writeWhy(id, ch, opt);
      if (why) { this.ev('writeNo', { id, ch, why }); return { ok: false, why }; }
      const p = this.players.get(id);
      // past the cap, your oldest written stone fades (never a refusal: CJ2-07)
      p.wrote = p.wrote.filter(sid => this.stones.some(k => k.id === sid && k.state !== 'gone'));
      while (p.wrote.length >= this.cj.own) {
        const old = this.stones.find(k => k.id === p.wrote[0]);
        p.wrote.shift();
        if (old) { const at = old.holder ? { x: old.holder.x, y: old.holder.y + HOLD_Y } : { x: old.x, y: old.y }; this.consume(old); this.ev('fade', { id, s: old.id, ch: old.ch, x: at.x, y: at.y }); }
      }
      if (this.stones.filter(s => s.state !== 'gone').length >= MAX_STONES) { this.ev('writeNo', { id, ch, why: 'full' }); return { ok: false, why: 'full' }; }
      const held = !p.hold && p.stun <= 0;
      let k;
      if (held) {
        k = this.addStone(ch, p.x, p.y + HOLD_Y, null);
        this.holdStone(p, k);
      } else {
        // just above head height in front of you, so it falls onto what is there (rock in the way: over your head)
        let x = p.x + p.face * (PW + SW + 0.05), y = p.y + PH + 0.1;
        if (this.overlaps(x, y, SW, SH, null, { restingOnly: true })) { x = p.x; y = p.y + HOLD_Y + SH + 0.05; }
        k = this.addStone(ch, x, y, null);
        k.vy = 1; k.placer = id; k.from = [x, y];
      }
      k.by = id; k.conj = true; k.home = [p.safe[0], p.safe[1]];
      p.wrote.push(k.id);
      if (this.cj.pool === 'crew') this.crewInk -= 1; else p.ink -= 1;
      p.wcd = this.cj.cooldown;
      if (!this.started) { this.started = true; this.ev('start', {}); }
      this.ev('write', { id, ch, s: k.id, held, pick: !!(opt && opt.pick), x: k.x, y: k.y });
      return { ok: true, stone: k, held };
    }

    // ---------- stones ----------
    addStone(ch, x, y, spring) {
      if (this.stones.filter(s => s.state !== 'gone').length >= MAX_STONES) return null;
      const g = RU.GLYPHS[ch];
      const k = {
        id: this.nextId++, ch, g, x, y, vx: 0, vy: 0, state: 'loose', holder: null, grounded: false,
        support: null, spring: spring || null, home: [x, y], from: null, placer: null, thrower: null,
        ready: 0, snap: null, pop: false, flying: false, pushed: false, pushT: 0,
      };
      this.stones.push(k);
      return k;
    }
    consume(k) {
      if (k.holder) k.holder.hold = null;
      k.state = 'gone'; k.holder = null;
      if (k.spring && k.spring.stone === k) { k.spring.stone = null; k.spring.wait = REGROW; }
      this.stones = this.stones.filter(s => s !== k);
    }

    stepStone(k, dt) {
      if (k.state === 'held') {
        const p = k.holder;
        k.x = p.x; k.y = p.y + HOLD_Y;
        return;
      }
      if (k.state === 'offer') {
        const o = k.offer;
        o.t += dt;
        const u = Math.min(1, o.t / OFFER_T), tx = this.pav.x, ty = this.pav.y + 1.1;
        k.x = o.x0 + (tx - o.x0) * u; k.y = o.y0 + (ty - o.y0) * u + Math.sin(u * Math.PI) * 1.2;
        if (u >= 1) this.win(k, o.by);
        return;
      }
      if (k.state !== 'loose') return;
      if (k.lift) return;                                   // a rising 云 is driven by stepLifts
      const was = k.grounded;
      // pushing: a stone that stops being pushed has come to rest in a new place
      if (k.pushed) {
        k.pushT -= dt;
        if (k.pushT <= 0) { k.pushed = false; this.settle(k); }
      }
      if (k.snap) { this.stepSnap(k, dt); return; }
      // horizontal flight: stop against rock or a resting stone, and land touching it
      if (k.vx) {
        const sx = this.sweep(k, SW, SH, 'x', k.vx * dt, k, { restingOnly: true });
        k.x = sx.v;
        if (sx.hit) {
          k.vx = 0;
          // R1: a throw that hits rock (a wall, a stone) has ended its flight right there: that is a delivery
          const d = k.dlv;
          if (d && d.mode === 'throw') { k.dlv = null; if (this.clock - d.at < 3) this.deliver(k, 'throw', d.by); }
        }
      }
      if (k.flying && !k.hit && this.bd.knock !== 'off' && this.players.size > 1) this.knock(k);
      if (!k.grounded && this.inGust(k.x, k.y + SH / 2)) k.vy = Math.min(2.5, k.vy + this.gs.up * dt);   // R6: a stone in an updraft floats
      else k.vy = Math.max(-MAX_FALL, k.vy - G * dt);
      const sy = this.sweep(k, SW, SH, 'y', k.vy * dt, k, { restingOnly: true });
      k.y = sy.v;
      if (sy.hit && k.vy <= 0) {
        const o = sy.hit;
        // landing on a stone off-centre: slide off it instead of balancing on a corner
        if (o.ref !== STATIC && Math.abs(k.x - o.ref.x) > this.fz.stackR) {
          const side = sgn(k.x - o.ref.x), nx = o.ref.x + side * (2 * SW + 0.01);
          // (and stop its flight: a thrown stone that kept its speed slid back over the corner every frame
          // and hung there in the air for good; found by the automated player, docs/AUTOTEST.md §5 S3)
          if (!this.overlaps(nx, k.y, SW, SH, k, { restingOnly: true })) { k.x = nx; k.vx = 0; k.grounded = false; k.support = null; return; }
        }
        // resting on rock with its middle over air: it tips over the edge
        if (o.ref === STATIC && !this.solid(Math.floor(k.x), o.cy)) {
          const side = this.solid(Math.floor(k.x) - 1, o.cy) ? 1 : -1;
          const nx = side > 0 ? Math.floor(k.x) + SW + 0.01 : Math.floor(k.x) + 1 - SW - 0.01;
          if (!this.overlaps(nx, k.y, SW, SH, k, { restingOnly: true })) { k.x = nx; k.vx = side * 0.5; k.grounded = false; k.support = null; return; }
        }
        k.vy = 0; k.vx = 0; k.grounded = true; k.support = o.ref === STATIC ? null : o.ref; k.flying = false;
        if (!was) {
          k.pushed = false; this.ev('thud', { s: k.id });
          // R1: a stone a player threw or set down, now at rest, is delivered (a regrown, forged, written or pushed stone never is)
          const d = k.dlv; k.dlv = null;
          if (d && this.clock - d.at < 3) this.deliver(k, d.mode, d.by);
          this.settle(k);
        }
      } else {
        if (sy.hit && k.vy > 0) k.vy = 0;
        k.grounded = false; k.support = null;
        // 木 does what it means: dropped into a gap, it grows across it
        if (RU.FILLS.includes(k.g.el) && k.vy < 0 && this.phase === 'play') {
          const run = this.gapRun(k);
          if (run) { this.growBridge(k, run); return; }
        }
      }
      if (k.y < WATER) this.returnStone(k, 'fell');
      if (k.grounded) { k.pop = false; k.flying = false; }
    }

    // A thrown stone hits a friend (CO-06, BODY.knock): they are thrown back; with 'loose' what they carry
    // flies out of their hands. Once per throw. Never the thrower.
    knock(k) {
      for (const q of this.players.values()) {
        if (q === k.thrower || q.stun > 0 || q.hold === k) continue;
        if (Math.abs(k.x - q.x) >= SW + PW || k.y >= q.y + PH || k.y + SH <= q.y) continue;
        const dir = k.vx ? sgn(k.vx) : sgn(q.x - k.x), bd = this.bd;
        q.vx = dir * bd.knockV; q.vy = 5; q.stun = 0.35; q.kick = 0.3; q.grounded = false; q.support = null;
        let lost = null;
        if (bd.knock === 'loose' && q.hold) { lost = q.hold; this.loosen(q, lost, q.x, q.y + HOLD_Y, dir * 2, 4); }
        k.hit = true; k.vx = -dir;
        this.ev('knock', { id: q.id, by: k.thrower ? k.thrower.id : null, s: k.id, ch: k.ch, lost: lost ? lost.ch : null, x: q.x, y: q.y });
        return;
      }
    }

    // The run of '_' cells this falling stone is in, if the stone's span covers it.
    gapRun(k) {
      const cy = Math.floor(k.y + 0.2), cx = Math.floor(k.x);
      if (this.cell(cx, cy) !== '_') return null;
      let a = cx, b = cx;
      while (this.cell(a - 1, cy) === '_') a--;
      while (this.cell(b + 1, cy) === '_') b++;
      const len = b - a + 1;
      return len <= (k.g.span || 0) ? { x0: a, x1: b + 1, cy } : null;
    }
    growBridge(k, run) {
      for (let x = run.x0; x < run.x1; x++) this.cells[run.cy][x] = '=';
      this.cellsV++;
      const m = { ch: k.ch, el: k.g.el, x0: run.x0, x1: run.x1, y: run.cy + 1, t: this.clock };
      this.bridges.push(m);
      this.ev('bridge', { ch: k.ch, el: k.g.el, x0: run.x0, x1: run.x1, y: run.cy + 1, by: k.placer });
      this.consume(k);
    }

    // ---------- forging on the ground ----------
    partners(k) {
      return this.stones.filter(o => o !== k && o.state === 'loose' && o.grounded && !o.snap && !o.committed && !(k.spring && o.spring && !k.from && !o.from));
    }

    // A loose stone has come to rest. In a placement: snap to the ideal spot (K4), forge when the
    // snap ends. Not in one but close: tell the player it was nearly (FG-D017 `near`).
    settle(k) {
      if (this.phase !== 'play' || k.committed) return;
      if (this.dusk > 0 && k.g.el === 'light' && !k.pop) this.setDusk(0, k.placer);
      const fz = this.fz, rel = bestRelation(k, this.partners(k), fz);
      k.ready = k.pop ? 2 : 1;
      if (!rel) {
        k.ready = 0;
        const wide = Object.assign({}, fz, { besideY: fz.besideY * 1.5, besideR: [fz.besideR[0] / 1.15, fz.besideR[1] * 1.5] });
        const near = bestRelation(k, this.partners(k), wide);
        if (near && fz.near && !k.pop) this.ev('near', { op: near.op, a: near.first.ch, b: near.second.ch, ia: near.first.id, ib: near.second.id, by: k.placer || null });
        return;
      }
      if (fz.snap > 0 && rel.err > 1e-6) {
        const o = rel.partner, top = rel.op === '⿱';
        const tx = top ? o.x : o.x + sgn(k.x - o.x) * fz.ideal;
        if (!this.overlaps(tx, k.y, SW, SH, k, { restingOnly: true, skip: new Set([o]) })) { k.snap = { t: 0, x0: k.x, x1: tx }; return; }
      }
    }
    stepSnap(k, dt) {
      const sn = k.snap;
      sn.t += dt;
      const u = Math.min(1, sn.t / this.fz.snap);
      k.x = sn.x0 + (sn.x1 - sn.x0) * u;
      if (u >= 1) k.snap = null;
    }

    stepFusion() {
      if (this.phase !== 'play') return;
      for (const k of this.stones.slice()) {
        if (!k.ready || k.snap || k.state !== 'loose' || !k.grounded) continue;
        const quiet = k.ready === 2;
        k.ready = 0;
        const rel = bestRelation(k, this.partners(k), this.fz);
        if (rel) this.tryForge(rel, k.placer || null, { quiet });
      }
    }

    // The single path for every forge attempt. Forges, rescues (K5) or duds; a dud uses nothing up.
    tryForge(rel, by, opt = {}) {
      const a = rel.first, b = rel.second, fz = this.fz;
      const pair = Math.min(a.id, b.id) + ',' + Math.max(a.id, b.id);
      if (this.cool.has(pair) && this.cool.get(pair) > this.clock) return null;
      let op = rel.op, first = a, second = b, ch = RU.fuse(op, a.ch, b.ch), rescued = false;
      if (!ch) {
        const alts = RU.mirrors(a.ch, b.ch).filter(r => r[0] !== '⿱⿰');
        if (fz.rescue === 'unique' && alts.length === 1) {
          const r = alts[0];
          op = r[0]; ch = r[3]; rescued = true;
          if (r[1] !== a.ch) { first = b; second = a; }
        } else {
          const why = alts.length ? 'mirror' : 'dud';
          if (fz.dudCd > 0) this.cool.set(pair, this.clock + fz.dudCd);
          if (!opt.quiet) this.ev('dud', { op, why, a: a.ch, b: b.ch, ia: a.id, ib: b.id, other: why === 'mirror' && fz.dudHint === 'other', by });
          return null;
        }
      }
      const bot = op === '⿱' ? second : null;
      const x = bot ? bot.x : (a.x + b.x) / 2, y = bot ? bot.y : Math.min(a.y, b.y);
      // whoever stood on the pieces is lifted off them, not trapped inside the result
      this.consume(a); this.consume(b);
      const k = this.addStone(ch, x, y, null);
      const wrong = ch !== this.L.want && !this.wantTree.has(ch);
      if (k) {
        k.from = [x, y]; k.home = [x, y]; k.vy = 6; k.pop = true; k.parts = [op, first.ch, second.ch];
        if (wrong && fz.wrongLife !== Infinity) k.life = fz.wrongLife;
      }
      this.ev('forge', { op, a: first.ch, b: second.ch, ch, x, y, s: k ? k.id : 0, by, rescued, wrong });
      if (k && k.g.el === 'dusk') this.setDusk(DUSK_TIME, by);
      return k;
    }

    // K7: a wrong-but-real character splits back into its two pieces.
    stepWrong(dt) {
      if (this.fz.wrongLife === Infinity || this.phase !== 'play') return;
      for (const k of this.stones.slice()) {
        if (k.life === undefined || k.state === 'gone' || k.state === 'offer') continue;
        k.life -= dt;
        if (k.life > 0) continue;
        const at = k.holder ? { x: k.holder.x, y: k.holder.y } : { x: k.x, y: k.y };
        const [op, ca, cb] = k.parts;
        this.consume(k);
        const out = [];
        for (const [ch, s] of [[ca, -1], [cb, 1]]) {
          const n = this.addStone(ch, at.x + s * 0.7, at.y + 0.3, null);
          if (n) { n.from = [n.x, n.y]; n.home = [n.x, at.y]; n.vy = 4; n.vx = s * 1.5; n.pop = true; out.push(n.id); }
        }
        this.ev('split', { s: k.id, ch: k.ch, op, a: ca, b: cb, out });
      }
    }

    setDusk(t, by) {
      const was = this.dusk > 0;
      this.dusk = t;
      if (was !== t > 0) this.ev('dusk', { on: t > 0, by: by || null });
    }

    // R1-R3: a delivery starts a reaction; this plays them out. 'legacy' keeps the old passive rule.
    stepWalls(dt) {
      if (this.rx.mode === 'legacy') this.stepWallsLegacy(); else this.stepReacts(dt);
    }
    // REACT.mode 'legacy' (the old passive rule, T F S only): a stone of the right element near the wall removes it, carried, lying or thrown.
    stepWallsLegacy() {
      for (const m of this.hedges) {
        if (m.done || !['T', 'F', 'S'].includes(m.ch)) continue;
        const W = RU.WALLS[m.wall];
        for (const k of this.stones) {
          if (k.state === 'gone' || k.g.el !== W.el) continue;
          const cx = k.x, cy = k.y + SH / 2;
          const dx = cx - clamp(cx, m.x0, m.x1), dy = cy - clamp(cy, m.y0, m.y1);
          if (Math.hypot(dx, dy) < RU.reachOf(k.g) + SW) {
            m.done = true;
            for (const [x, y] of m.cells) this.cells[y][x] = '.';
            this.cellsV++;
            this.burnt.push({ x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, t: this.clock, wall: m.wall });
            this.ev(W.verb, { id: m.id, wall: m.wall, ch: k.ch, x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, by: k.holder ? k.holder.id : k.placer });
            break;
          }
        }
      }
    }

    // ====================================================================================================
    // The upgrade (docs/upgrade/RULES-SPEC.md). R1 deliveries, R2 the reaction, R3 cost and counters,
    // R4 bearing, R5 cliffs and sockets, R6 lifts and gusts. All state here survives snapshot()/restore().
    // ====================================================================================================

    // ---------- R4: bearing ----------
    // 1 for a stone on rock, else one more than the stone it rests on
    levelOf(k) {
      let n = 1;
      for (let r = k.support; r && r !== STATIC && r.ch && n < 16; r = r.support) n++;
      return n;
    }
    // may a player stand on stone k? Bearing glyphs hold you up to BEAR.stackMax high; anything else only on the ground
    canStand(k) {
      if (this.br.inert === 'solid' || k.lift) return true;
      const lv = this.levelOf(k);
      if (lv === 1) return true;
      return !!(k.g && k.g.bear) && lv <= this.br.stackMax;
    }

    // ---------- R1: deliveries ----------
    // distance from a point to an obstacle's box
    distTo(m, x, y) { return Math.hypot(x - clamp(x, m.x0, m.x1), y - clamp(y, m.y0, m.y1)); }
    busy(m) { return this.reacts.some(r => r.tid === m.id); }
    cellReacting(cx, cy) {
      return this.reacts.some(r => r.target && cx >= r.target.x0 && cx < r.target.x1 && cy >= r.target.y0 && cy < r.target.y1);
    }
    // the obstacle nearest (x, y) within the stone's reach (tie: the lower x), any kind
    nearestTarget(g, x, y) {
      let best = null, bd = Infinity;
      for (const m of this.hedges) {
        if (m.done) continue;
        const d = this.distTo(m, x, y);
        if (d < RU.reachOf(g) + SW && (d < bd - 1e-9 || (Math.abs(d - bd) <= 1e-9 && best && m.x0 < best.x0))) { best = m; bd = d; }
      }
      return best;
    }
    rowFor(m, ag, mode) { return RU.REACTIONS.find(r => r.target === m.ch && r.agent === ag && r.modes.includes(mode)) || null; }
    // what GRAB's verb would do for the stone `p` holds: { m, row, verb } or null
    verbFor(p) {
      const h = p.hold;
      if (!h || !this.vb.on || this.rx.mode !== 'new' || h.committed || !p.grounded) return null;
      const ag = RU.agentOf(h.g), verb = RU.VERBS[ag];
      if (!verb) return null;
      let best = null, bd = Infinity;
      for (const m of this.hedges) {
        if (m.done || this.busy(m) || !this.rowFor(m, ag, 'verb')) continue;
        const cx = (m.x0 + m.x1) / 2;
        if ((cx - p.x) * p.face < -0.3 && Math.abs(cx - p.x) > 0.8) continue;           // facing it
        const d = this.distTo(m, p.x, p.y + HOLD_Y + SH / 2);
        if (d < RU.reachOf(h.g) + SW && d < bd) { best = m; bd = d; }
      }
      return best ? { m: best, row: this.rowFor(best, ag, 'verb'), verb } : null;
    }

    // A stone has been delivered: thrown (its flight ended), set down by a player, or (the verb) pressed.
    // Returns true if it started anything (a reaction or a build).
    deliver(k, mode, by) {
      if (this.rx.mode !== 'new' || this.phase !== 'play' || k.committed || k.state === 'gone') return false;
      const g = k.g, ag = RU.agentOf(g), cx = k.x, cy = k.y + SH / 2;
      // a gust: 风 thrown or set stands up an updraft where it lies
      if (g.build === 'gust') { this.addGust(k, by); return true; }
      const m = ag ? this.nearestTarget(g, cx, cy) : null;
      const row = m && !this.busy(m) ? this.rowFor(m, ag, mode) : null;
      if (m && this.busy(m) && ag) { this.ev('react.refused', { why: 'busy', ch: k.ch, by, x: cx, y: cy, target: m.id }); return false; }
      if (row) { this.startReact(k, m, row, mode, by); return true; }
      // a build at a cliff foot
      if (g.build && BUILDING.includes(g.build)) {
        const r = this.tryBuild(k, by);
        if (r) return true;
      }
      // a counter with no target: the delivery still has its consequence
      const hits = ag ? this.counterHits(ag, cx, cy, g, k) : [];
      if (hits.length) { this.startReact(k, null, null, mode, by, hits); return true; }
      if (m && ag) this.ev('react.refused', { why: 'wrong', ch: k.ch, by, x: cx, y: cy, target: m.id, wall: m.wall });
      return false;
    }

    startReact(k, m, row, mode, by, hits) {
      const id = this.nextReact++;
      const wind = mode === 'verb' ? this.rx.wind : 0;
      const dur = row && row.result === 'root' ? this.rt.t : this.rx.dur;
      const r = {
        id, kind: m ? m.wall : 'collateral', result: row ? row.result : 'collateral', tid: m ? m.id : null,
        target: m ? { id: m.id, x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1 } : null,
        ch: k.ch, sid: k.id, by: by || null, t: 0, wind, dur, mode, x: k.holder ? k.holder.x : k.x, y: (k.holder ? k.holder.y + HOLD_Y : k.y) + SH / 2,
      };
      k.committed = id;
      this.reacts.push(r);
      this.ev('react.start', { id, kind: r.kind, ch: r.ch, by: r.by, x: r.x, y: r.y, target: r.tid, mode, wind, dur, result: r.result });
      return r;
    }
    reactProgress(r) { return clamp((r.t - r.wind) / r.dur, 0, 1); }

    // R3: the other things this agent does within its reach of (x, y): [{ kind, what, ... }]
    counterHits(ag, x, y, g, self) {
      const out = [], reach = RU.reachOf(g) + SW;
      for (const c of RU.COUNTERS) {
        if (c.agent !== ag) continue;
        for (const h of c.hits) {
          if (h === 'bridge-wood' || h === 'bridge-earth') {
            const el = h === 'bridge-wood' ? 'wood' : 'earth';
            for (const b of this.bridges) if (b.el === el && Math.hypot(x - clamp(x, b.x0, b.x1), y - clamp(y, b.y - 1, b.y)) < reach) out.push({ kind: 'bridge', b, result: c.result });
          } else if (h === 'w' || h === 'e') {
            for (const bt of this.built) {
              if (!bt.cells.some(([cx, cy, ch]) => ch === h && this.cell(cx, cy) === h && Math.hypot(x - clamp(x, cx, cx + 1), y - clamp(y, cy, cy + 1)) < reach)) continue;
              out.push({ kind: 'built', bt, cell: h, result: c.result });
            }
          } else if (h === 'stone-wood') {
            for (const o of this.stones) if (o !== self && o.state === 'loose' && o.grounded && !o.committed && o.g.el === 'wood' && Math.hypot(x - o.x, y - (o.y + SH / 2)) < reach) out.push({ kind: 'stone', o, result: c.result });
          }
        }
      }
      return out;
    }

    stepReacts(dt) {
      for (const m of this.hedges) { if (m.scorch > 0) m.scorch = Math.max(0, m.scorch - dt); if (m.wet > 0) m.wet = Math.max(0, m.wet - dt); }
      for (const r of this.reacts.slice()) { r.t += dt; if (r.t >= r.wind + r.dur - 1e-9) this.finishReact(r); }
      for (const st of this.steams) st.t -= dt;
      this.steams = this.steams.filter(st => st.t > 0);
    }
    clearHedge(m, how) {
      for (const [x, y] of m.cells) this.cells[y][x] = '.';
      m.done = true;
      this.cellsV++;
      this.burnt.push({ x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, t: this.clock, wall: m.wall });
    }
    finishReact(r) {
      this.reacts = this.reacts.filter(o => o !== r);
      const k = this.stones.find(s => s.id === r.sid) || null;
      const m = r.tid ? this.hedges.find(h => h.id === r.tid) : null;
      const goal = !!k && k.ch === this.L.want;
      if (k) k.committed = 0;
      const at = k ? (k.holder ? { x: k.holder.x, y: k.holder.y + HOLD_Y } : { x: k.x, y: k.y }) : { x: r.x, y: r.y };
      let result = r.result;
      if (m) {
        if (m.done) result = 'moot';
        else if (r.result === 'clear' || r.result === 'root') this.clearHedge(m);
        else if (r.result === 'scorch') { m.scorch = this.ck.window; result = 'scorch'; }
        else if (r.result === 'crack') {
          if (m.scorch > 0) { this.clearHedge(m); result = 'crack'; } else { m.wet = this.ck.window; result = 'wet'; }
        } else if (r.result === 'steam') {
          this.steams = this.steams.filter(st => st.id !== m.id);
          this.steams.push({ id: m.id, x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, t: this.sm.t });
        } else if (r.result === 'cover') { for (const [x, y] of m.cells) this.cells[y][x] = '.'; m.done = true; this.cellsV++; }
        else if (r.result === 'dam') { for (const [x, y] of m.cells) this.cells[y][x] = 'e'; m.done = true; this.cellsV++; this.built.push({ id: this.nextBuild++, build: 'dam', ch: r.ch, by: r.by, cells: m.cells.map(([x, y]) => [x, y, 'e']), t: this.clock }); }
      }
      // R3: the counters
      if (result !== 'moot' && k) this.applyCounters(k, at, r);
      // legacy event names the page already plays for the three old walls (burn, douse, dispel)
      if (m && result !== 'moot' && (r.result === 'clear' || r.result === 'root' || result === 'crack')) {
        const W = RU.WALLS[m.wall];
        this.ev(W.verb, { id: m.id, wall: m.wall, ch: r.ch, x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, by: r.by });
      }
      // spent: gone through the usual path, so a spring regrows it. The goal stone is never spent (it must still be offered).
      const spent = !!k && result !== 'moot' && !goal;
      if (spent) this.consume(k);
      this.ev('react.done', { id: r.id, kind: r.kind, ch: r.ch, by: r.by, result, x: at.x, y: at.y, spent, target: r.tid });
    }
    applyCounters(k, at, r) {
      const ag = RU.agentOf(k.g);
      if (!ag) return;
      const hits = this.counterHits(ag, at.x, at.y + SH / 2, k.g, k);
      for (const h of hits) {
        let what = h.kind;
        if (h.kind === 'bridge') {
          const b = h.b, row = b.y - 1;
          if (!this.bridges.includes(b)) continue;
          for (let x = b.x0; x < b.x1; x++) if (this.cells[row][x] === '=') this.cells[row][x] = '_';
          this.bridges = this.bridges.filter(o => o !== b);
          this.cellsV++;
          what = 'bridge ' + b.ch;
        } else if (h.kind === 'built') {
          const bt = h.bt, ch = h.cell;
          let n = 0;
          for (const c of bt.cells) if (c[2] === ch && this.cell(c[0], c[1]) === ch) { this.cells[c[1]][c[0]] = '.'; n++; }
          if (!n) continue;
          this.cellsV++;
          if (bt.cells.every(c => this.cell(c[0], c[1]) !== c[2])) this.built = this.built.filter(o => o !== bt);
          what = bt.build + ' ' + bt.ch;
        } else if (h.kind === 'stone') {
          if (h.o.state === 'gone') continue;
          what = 'stone ' + h.o.ch;
          this.ev('collateral', { what, ch: k.ch, result: h.result, x: h.o.x, y: h.o.y, by: r.by, id: r.id });
          this.consume(h.o);
          continue;
        }
        this.ev('collateral', { what, ch: k.ch, result: h.result, x: at.x, y: at.y, by: r.by, id: r.id });
      }
    }

    // ---------- R5: building at a cliff foot ----------
    // The cells a build would take at socket `sk` for glyph g, or null if they do not fit. Every shape is climbable
    // by plain jumps: ledges at most 1 up and at most 2 across.
    buildShape(g, sk) {
      const n = Math.min(g.h || 1, sk.H), fx = sk.x - 0.5, s = sk.s, cells = [];
      if (g.build === 'trunk') {
        // A tree leaning on the face: the trunk (drawn, not solid) runs up against it and a branch ledge reaches out at each
        // height, one cell higher and one cell nearer the face each time, the top one touching the cliff top. Ledge 0 is the
        // outermost, nothing floats over the way in, and nothing is above another ledge to knock your head on: a plain jump
        // takes every step (1 up, 1 across).
        for (let i = 0; i < n; i++) cells.push([fx + s * (n - 1 - i), sk.y + i, 'w']);
        return { cells, trunk: { x: fx, y: sk.y, n }, n };
      }
      // ramp (earth) and peak (rock): a stair, one cell run per cell rise, the tall end against the face
      const ch = g.build === 'ramp' ? 'e' : '#';
      for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) cells.push([fx + s * j, sk.y + i, ch]);
      return { cells, n };
    }
    tryBuild(k, by) {
      let sk = null, bd = Infinity;
      for (const o of this.sockets) {
        const d = Math.abs(k.x - o.x);
        if (d <= this.sk.reach && Math.abs(k.y - o.y) < 0.7 && d < bd) { sk = o; bd = d; }
      }
      if (!sk) return false;
      const shape = this.buildShape(k.g, sk);
      const free = shape.cells.every(([x, y]) => x >= 0 && x < this.w && y >= 0 && y < this.h && !this.solid(x, y) && this.cell(x, y) !== 'W' &&
        !this.stones.some(o => o !== k && o.state === 'loose' && Math.abs(o.x - (x + 0.5)) < SW + 0.5 - 0.02 && o.y < y + 1 - 0.02 && o.y + SH > y + 0.02) &&
        ![...this.players.values()].some(q => Math.abs(q.x - (x + 0.5)) < PW + 0.5 - 0.02 && q.y < y + 1 - 0.02 && q.y + PH > y + 0.02));
      if (!free) { this.ev('build.fail', { why: 'no room', ch: k.ch, by, x: sk.x, y: sk.y }); return false; }
      for (const [x, y, c] of shape.cells) this.cells[y][x] = c;
      this.cellsV++;
      const b = { id: this.nextBuild++, build: k.g.build, ch: k.ch, by: by || null, cells: shape.cells, t: this.clock };
      if (shape.trunk) b.trunk = shape.trunk;
      this.built.push(b);
      this.ev('build', { id: b.id, ch: k.ch, build: b.build, h: shape.n, x: sk.x, y: sk.y, by: by || null, cliff: sk.H });
      this.consume(k);
      return true;
    }
    // R5 hints: the socket within HINT.radius that the stone you carry would answer (the renderer glows its mark), or null
    hint(p) {
      if (this.ht.mode === 'off' || !p.hold || !BUILDING.includes(p.hold.g.build)) return null;
      for (const sk of this.sockets) {
        if (Math.abs(p.x - sk.x) <= this.ht.radius && Math.abs(p.y - sk.y) <= 2.5 && (p.hold.g.h || 1) >= sk.H) return sk;
      }
      return null;
    }

    // ---------- R6: lifts and gusts ----------
    addGust(k, by) {
      const gu = { id: this.nextGust++, x: k.x, y: k.y, t: this.gs.t, ch: k.ch, sid: k.id };
      this.gusts.push(gu);
      this.ev('gust', { id: gu.id, ch: k.ch, x: k.x, y: k.y, by: by || null });
    }
    // is (x, y) in an updraft column? A 风 stone's column, or a vent V with a 风 stone lying on or beside it
    inGust(x, y) {
      for (const gu of this.gusts) if (Math.abs(x - gu.x) < 0.7 && y > gu.y - 0.2 && y < gu.y + this.gs.h) return true;
      for (const v of this.vents) {
        if (Math.abs(x - (v.x + 0.5)) < 0.7 && y > v.y - 0.2 && y < v.y + this.gs.h && this.windAt(v)) return true;
      }
      return false;
    }
    windAt(v) { return this.stones.some(o => o.state === 'loose' && o.g.build === 'gust' && Math.abs(o.x - (v.x + 0.5)) < 1.6 && Math.abs(o.y - v.y) < 1.6); }
    get vents() {
      if (!this._vents || this._ventsV !== this.cellsV) {
        this._vents = []; this._ventsV = this.cellsV;
        for (let cy = 0; cy < this.h; cy++) for (let cx = 0; cx < this.w; cx++) if (this.cells[cy][cx] === 'V') this._vents.push({ x: cx, y: cy });
      }
      return this._vents;
    }
    stepGusts(dt) {
      for (const gu of this.gusts) gu.t -= dt;
      this.gusts = this.gusts.filter(gu => gu.t > 0);
    }
    // a 云 stone carries whoever stands on it up for LIFT.t, then drifts down and disperses
    stepLifts(dt) {
      for (const k of this.stones.slice()) {
        if (k.g.build !== 'lift' || k.state !== 'loose') continue;
        const riders = [...this.players.values()].filter(p => p.support === k);
        if (!k.lift) {
          if (k.grounded && riders.length && this.phase === 'play') { k.lift = { t: 0, y0: k.y, ph: 'up' }; this.ev('lift', { id: k.id, ch: k.ch, x: k.x, y: k.y, by: riders[0].id }); }
          continue;
        }
        const L = k.lift;
        L.t += dt;
        let dy = 0;
        if (L.ph === 'up') {
          dy = Math.min(this.lf.speed * dt, L.y0 + this.lf.max - k.y);
          if (dy > 0) {
            const sy = this.sweep(k, SW, SH, 'y', dy, k, { restingOnly: true, skip: new Set(this.stones.filter(o => o.support === k)) });
            const room = sy.v - k.y;
            dy = Math.max(0, room);
            for (const p of riders) if (dy > 0 && this.overlaps(p.x, p.y + dy, PW, PH, null, { skip: new Set([k]), restingOnly: true })) dy = 0;
          }
          if (dy <= 1e-6 || L.t >= this.lf.t) { L.ph = 'down'; L.t = 0; dy = 0; }
        } else {
          const v = 1.5 / this.lf.down;
          dy = -v * dt;
        }
        if (dy) {
          k.y += dy;
          for (const o of this.stones) if (o.support === k && o.state === 'loose') o.y += dy;
          for (const p of riders) { p.y += dy; p.vy = 0; p.grounded = true; p.support = k; }
        }
        k.grounded = true; k.vx = k.vy = 0;
        if (L.ph === 'down' && L.t >= this.lf.down) {
          for (const p of riders) { p.support = null; p.grounded = false; }
          for (const o of this.stones) if (o.support === k) { o.support = null; o.grounded = false; }
          this.ev('lift.end', { id: k.id, ch: k.ch, x: k.x, y: k.y });
          this.consume(k);
        }
      }
    }

    // ---------- the rest of the new cells ----------
    // embers hurt (unless steaming); a current carries loose stones (not 石) and nudges players
    stepCells(dt) {
      const flow = this.flow;
      for (const p of this.players.values()) {
        if (p.stun > 0) continue;
        let wet = false;
        for (let cx = Math.floor(p.x - PW); cx <= Math.floor(p.x + PW - EPS); cx++) for (let cy = Math.floor(p.y); cy <= Math.floor(p.y + PH - 0.05); cy++) {
          const c = this.cell(cx, cy);
          if (c === 'L' && !this.steams.some(st => cx >= st.x0 && cx < st.x1 && cy >= st.y0 && cy < st.y1)) { this.ouch(p, sgn(p.x - (cx + 0.5)) || -p.face, true, 'embers'); }
          else if (c === 'W') wet = true;
        }
        if (wet) p.x = this.sweep(p, PW, PH, 'x', flow * this.cu.body * dt, null, { restingOnly: true }).v;
      }
      for (const k of this.stones) {
        if (k.state !== 'loose' || k.g.build === 'anchor' || k.committed || k.lift) continue;
        if (this.cell(Math.floor(k.x), Math.floor(k.y + 0.3)) === 'W') {
          const sx = this.sweep(k, SW, SH, 'x', flow * this.cu.stone * dt, k, { restingOnly: true });
          if (Math.abs(sx.v - k.x) > 1e-6) { k.x = sx.v; }
          if (k.grounded && !this.floorOk(k)) { k.grounded = false; k.support = null; }
        }
      }
    }
    // does a grounded stone still have something under it?
    floorOk(k) {
      return this.sweep({ x: k.x, y: k.y }, SW, 0.01, 'y', -0.05, k, { restingOnly: true }).hit != null;
    }

    stepSprings(dt) {
      if (!this.L.regrow) return;
      for (const sp of this.springs) {
        if (sp.stone) continue;
        sp.wait -= dt;
        if (sp.wait > 0) continue;
        // never grow under or into another stone or a player
        const busy = this.stones.some(o => Math.abs(o.x - sp.x) < 1.4 && Math.abs(o.y - sp.y) < 1.5) ||
          [...this.players.values()].some(p => Math.abs(p.x - sp.x) < SW + PW && Math.abs(p.y - sp.y) < SH);
        if (busy) {
          // something lies on its spot (often a character forged right there): say so once, after a while
          sp.wait = 0.5; sp.blocked = (sp.blocked || 0) + 0.5;
          if (sp.blocked >= BLOCKED_SAY && !sp.told) { sp.told = true; this.ev('springBlocked', { ch: sp.ch, x: sp.x, y: sp.y }); }
          continue;
        }
        const k = this.addStone(sp.ch, sp.x, sp.y, sp);
        sp.blocked = 0; sp.told = false;
        if (k) { sp.stone = k; k.grounded = true; this.ev('regrow', { s: k.id, ch: k.ch }); } else sp.wait = 1;
      }
    }

    stepGems() {
      for (const p of this.players.values()) {
        const cx = p.x, cy = p.y + PH / 2;
        for (const [list, glow] of [[this.gems, false], [this.glow, true]]) {
          for (let i = 0; i < list.length; i++) {
            const g = list[i];
            if (g.got || (glow && !(this.dusk > 0))) continue;
            if (Math.hypot(cx - g.x, cy - g.y) < 0.75) {
              g.got = true; p.gems++;
              this.refill(p, 'g' + (glow ? 'l' : '') + i, 'gem');
              this.ev('gem', { i, glow, id: p.id });
            }
          }
        }
      }
    }

    checkWin() {
      for (const k of this.stones) {
        if (k.state !== 'loose' || !k.grounded || k.ch !== this.L.want) continue;
        if (Math.abs(k.x - this.pav.x) < 1.2 && Math.abs(k.y - this.pav.y) < 0.6) { this.win(k, k.placer); return; }
      }
    }
    win(k, by) {
      if (this.phase !== 'play') return;
      k.state = 'scored'; k.x = this.pav.x; k.y = this.pav.y + 1.1;
      const got = this.gems.filter(g => g.got).length + this.glow.filter(g => g.got).length;
      this.phase = 'won';
      this.result = { ch: k.ch, by: by || null, time: Math.round(this.time * 10) / 10, gems: got, total: this.gems.length + this.glow.length, last: this.index === this.isles.length - 1 };
      this.ev('win', this.result);
    }

    // ---------- snapshot: the whole isle as plain data (docs/CO-OP.md §4) ----------
    // The server runs the world and sends this to every phone; a phone's world restore()s it and draws.
    // restore(snapshot()) on a fresh world steps on bit for bit the same (sim-test, group Snapshot).
    // Keys that start with '_' belong to the page (interpolation) and are never sent or cleared.
    snapshot(opt) {
      const ref = r => r == null ? null : r === STATIC ? 'T' : isBody(r) ? 'p:' + r.id : 's:' + r.id;
      const players = [...this.players.values()].map(p => {
        const o = {};
        for (const key in p) {
          if (key[0] === '_') continue;
          const v = p[key];
          o[key] = key === 'support' ? ref(v) : key === 'hold' ? (v ? v.id : null) : key === 'src' ? [...v] : copy(v);
        }
        return o;
      });
      const springs = this.springs;
      const stones = this.stones.map(k => {
        const o = {};
        for (const key in k) {
          if (key[0] === '_' || key === 'g') continue;
          const v = k[key];
          o[key] = key === 'holder' || key === 'thrower' ? (v ? v.id : null) : key === 'support' ? ref(v) : key === 'spring' ? (v ? springs.indexOf(v) : null) : copy(v);
        }
        return o;
      });
      const s = {
        index: this.index, prof: this.profileOverride, knock: this.knockOverride, bear: this.bearOverride, cellsV: this.cellsV,
        time: this.time, clock: this.clock, started: this.started, phase: this.phase, result: copy(this.result),
        dusk: this.dusk, cool: [...this.cool], nextId: this.nextId, crewInk: this.crewInk,
        springs: springs.map(sp => ({ ch: sp.ch, x: sp.x, y: sp.y, stone: sp.stone ? sp.stone.id : null, wait: sp.wait, blocked: sp.blocked || 0, told: !!sp.told })),
        bridges: copy(this.bridges), burnt: copy(this.burnt), hedges: this.hedges.map(m => m.done),
        hedgeS: this.hedges.map(m => [m.scorch, m.wet]),
        reacts: copy(this.reacts), nextReact: this.nextReact, built: copy(this.built), nextBuild: this.nextBuild,
        steams: copy(this.steams), gust: copy(this.gusts), nextGust: this.nextGust,
        lift: this.stones.filter(k => k.lift).map(k => Object.assign({ id: k.id }, copy(k.lift))),   // informational: each stone carries its own `lift`
        gems: this.gems.map(g => g.got), glow: this.glow.map(g => g.got), clouds: this.clouds.map(c => c.t),
        players, stones,
      };
      if (!opt || opt.cells !== false) s.cells = this.cells.map(r => r.join(''));
      return s;
    }
    restore(s) {
      if (s.index !== this.index) this.load(s.index);
      if ((s.prof || null) !== this.profileOverride) this.setProfile(s.prof);
      if ((s.knock || null) !== this.knockOverride) this.setKnock(s.knock);
      if ((s.bear || null) !== this.bearOverride) this.setBearing(s.bear);
      // the map changes only with a bridge or a burnt wall; the server sends it then (and on a new isle)
      if (s.cells) { this.cells = s.cells.map(r => r.split('')); this.cellsV = s.cellsV; }
      for (const key of ['time', 'clock', 'started', 'phase', 'dusk', 'nextId', 'crewInk']) this[key] = s[key];
      this.result = copy(s.result);
      this.cool = new Map(s.cool);
      s.hedges.forEach((d, i) => { if (this.hedges[i]) this.hedges[i].done = d; });
      (s.hedgeS || []).forEach(([sc, wt], i) => { if (this.hedges[i]) { this.hedges[i].scorch = sc; this.hedges[i].wet = wt; } });
      this.reacts = copy(s.reacts || []); this.nextReact = s.nextReact || 1;
      this.built = copy(s.built || []); this.nextBuild = s.nextBuild || 1;
      this.steams = copy(s.steams || []); this.gusts = copy(s.gust || []); this.nextGust = s.nextGust || 1;
      s.gems.forEach((d, i) => { if (this.gems[i]) this.gems[i].got = d; });
      s.glow.forEach((d, i) => { if (this.glow[i]) this.glow[i].got = d; });
      s.clouds.forEach((t, i) => { if (this.clouds[i]) this.clouds[i].t = t; });
      this.bridges = copy(s.bridges); this.burnt = copy(s.burnt);
      // reuse the objects by id: the page keeps its interpolation on them
      const fill = (obj, o, special) => {
        for (const key of Object.keys(obj)) if (key[0] !== '_' && !(key in o)) delete obj[key];
        for (const key in o) if (!special.includes(key)) obj[key] = copy(o[key]);
        return obj;
      };
      const oldP = this.players, oldS = new Map(this.stones.map(k => [k.id, k]));
      this.players = new Map();
      for (const o of s.players) this.players.set(o.id, fill(oldP.get(o.id) || {}, o, ['support', 'hold', 'src']));
      this.stones = s.stones.map(o => fill(oldS.get(o.id) || {}, o, ['holder', 'thrower', 'support', 'spring']));
      const byId = new Map(this.stones.map(k => [k.id, k]));
      const deref = r => r == null ? null : r === 'T' ? STATIC : r[0] === 'p' ? this.players.get(r.slice(2)) || null : byId.get(+r.slice(2)) || null;
      this.springs = s.springs.map(sp => ({ ch: sp.ch, x: sp.x, y: sp.y, stone: sp.stone == null ? null : byId.get(sp.stone) || null, wait: sp.wait, blocked: sp.blocked, told: sp.told }));
      for (const o of s.players) {
        const p = this.players.get(o.id);
        p.support = deref(o.support); p.hold = o.hold == null ? null : byId.get(o.hold) || null; p.src = new Set(o.src);
      }
      for (const o of s.stones) {
        const k = byId.get(o.id);
        k.g = RU.GLYPHS[k.ch];
        k.holder = o.holder == null ? null : this.players.get(o.holder) || null;
        k.thrower = o.thrower == null ? null : this.players.get(o.thrower) || null;
        k.support = deref(o.support);
        k.spring = o.spring == null ? null : this.springs[o.spring] || null;
      }
      this.events = [];
    }

    // The placement every resting stone is in right now, for the frames drawn round them:
    // [{ op, a, b, err }] with a the first piece. Each pair once.
    placements() {
      const out = [], seen = new Set();
      for (const k of this.stones) {
        if (k.state !== 'loose' || !k.grounded || k.snap) continue;
        const rel = bestRelation(k, this.partners(k), this.fz);
        if (!rel) continue;
        const key = Math.min(rel.first.id, rel.second.id) + ',' + Math.max(rel.first.id, rel.second.id);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ op: rel.op, a: rel.first, b: rel.second, err: rel.err });
      }
      return out;
    }
  }

  const api = { World, FORGE, QI, ASSIST, CONJURE, BODY, REACT, VERB, BEAR, HINT, LIFT, GUST, CRACK, STEAM, ROOT, SOCKET, CLIFF, CURRENT, KNOCKS, PROFILES, knobs, isBody, relate, bestRelation, STATIC,
    consts: { G, PW, PH, SW, SH, RUN, CARRY_RUN, HOLD_Y, WATER, DUSK_TIME, REGROW, PAV_R } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
