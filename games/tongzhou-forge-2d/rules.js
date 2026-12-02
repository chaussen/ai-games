// 同舟 · Glyph Isles 2D — the character rules, shared by the sim (require) and the page (<script>).
// Ported by hand from games/tongzhou-forge/levels.js (never imported across games). The data is
// content.js, a copy of the 3D game's packed content (glyphs, recipes, variant forms).
//
// Where a piece sits decides the character. A recipe is [op, first, second, result]:
//   ⿰ first is on the left (as seen on screen)   ⿱ first is on top
// Order matters: 日 ⿰ 月 is 明, 月 ⿰ 日 is nothing. Recipes use base pieces (水, not 氵); the
// variant shapes in DATA.forms are display only. In the side view the screen axes ARE the world
// axes: beside means touching left-right, on top means resting on top.
(function (root) {
  'use strict';
  const DATA = (typeof module !== 'undefined' && module.exports) ? require('./content.js') : root.WContent;
  const GLYPHS = DATA.glyphs;
  const OPS = ['⿰', '⿱', '⿴', '⿵', '⿱⿰'];
  const RECIPE_LIST = DATA.recipes.map(r => Object.freeze(r.slice()));
  const RECIPES = {};
  RECIPE_LIST.forEach(r => { RECIPES[r[0] + r[1] + r[2]] = r[3]; });

  // The result of placing `a` and `b` in relation `op`, or null. There is no order-free form.
  function fuse(op, a, b) {
    if (OPS.indexOf(op) < 0) throw new Error('fuse(op, a, b): unknown op ' + JSON.stringify(op));
    return RECIPES[op + a + b] || null;
  }
  // Every recipe made of exactly these two pieces, in any op and either order.
  const mirrors = (a, b) => RECIPE_LIST.filter(r => (r[1] === a && r[2] === b) || (r[1] === b && r[2] === a));
  // The glyph to draw for `ch` in slot `slot` (1 = first) of `op`: 水 on the left draws as 氵.
  const FORMS = DATA.forms || {};
  const form = (ch, op, slot) => (FORMS[ch] && FORMS[ch][op + slot]) || ch;

  // Walls that stand until the right kind of stone is DELIVERED to them (docs/upgrade/RULES-SPEC.md R1):
  // thrown, set down beside them, or poured / lit / shone with the contextual verb. Carrying or lying near does nothing.
  // `verb` is the legacy event name the page already plays (burn, douse, dispel).
  const WALLS = {
    thorn: { el: 'fire', verb: 'burn', name: 'thorns' },
    flame: { el: 'water', verb: 'douse', name: 'flames' },
    shade: { el: 'light', verb: 'dispel', name: 'shade' },
    boulder: { el: 'fire', verb: 'crack', name: 'boulder' },
    gate: { el: 'metal', verb: 'chop', name: 'gate' },
    bars: { el: 'fire', verb: 'melt', name: 'iron bars' },
    embers: { el: 'water', verb: 'steam', name: 'embers' },
    current: { el: 'earth', verb: 'dam', name: 'current' },
  };
  // the map character of each removable obstacle
  const WALL_OF = { T: 'thorn', F: 'flame', S: 'shade', R: 'boulder', D: 'gate', M: 'bars', L: 'embers', W: 'current' };
  // Stones that fill a gap they fall into: wood grows a bridge, earth raises a mound.
  const FILLS = ['wood', 'earth'];
  const reachOf = g => (g && g.reach) || 1.3;

  // ---- R1: what a stone IS when it is delivered. The family (`el`) is the agent; the verb is what the GRAB button says.
  const VERBS = {
    fire:  { key: 'light', cn: '点', py: 'diǎn', en: 'light' },
    water: { key: 'pour',  cn: '泼', py: 'pō',   en: 'pour' },
    light: { key: 'shine', cn: '照', py: 'zhào', en: 'shine' },
    metal: { key: 'chop',  cn: '砍', py: 'kǎn',  en: 'chop' },
  };
  const agentOf = g => (g && ['fire', 'water', 'light', 'metal', 'earth', 'wood'].includes(g.el)) ? g.el : null;
  // ---- R3: the reaction table. One row per (target, agent). `modes`: how it may be delivered (verb needs a VERBS entry).
  //   result: clear (cells go), scorch (a first step: the boulder is hot), crack (needs the scorch), wet (water first: nothing yet),
  //           steam (embers cross for STEAM.t), cover (earth smothers embers for good), dam (earth stops a current),
  //           root (a 木 set at the foot splits it after ROOT.t)
  const REACTIONS = [
    { target: 'T', agent: 'fire',  modes: ['throw', 'set', 'verb'], result: 'clear' },
    { target: 'F', agent: 'water', modes: ['throw', 'set', 'verb'], result: 'clear' },
    { target: 'F', agent: 'earth', modes: ['throw', 'set'],         result: 'clear', say: 'smother' },
    { target: 'S', agent: 'light', modes: ['throw', 'set', 'verb'], result: 'clear' },
    { target: 'D', agent: 'metal', modes: ['throw', 'set', 'verb'], result: 'clear' },
    { target: 'D', agent: 'fire',  modes: ['throw', 'set', 'verb'], result: 'clear', say: 'burn' },
    { target: 'M', agent: 'fire',  modes: ['throw', 'set', 'verb'], result: 'clear', say: 'melt' },
    { target: 'R', agent: 'fire',  modes: ['throw', 'set', 'verb'], result: 'scorch' },
    { target: 'R', agent: 'water', modes: ['throw', 'set', 'verb'], result: 'crack' },
    { target: 'R', agent: 'wood',  modes: ['set'],                  result: 'root' },
    { target: 'L', agent: 'water', modes: ['throw', 'set', 'verb'], result: 'steam' },
    { target: 'L', agent: 'earth', modes: ['throw', 'set'],         result: 'cover' },
    { target: 'W', agent: 'earth', modes: ['throw', 'set'],         result: 'dam' },
  ];
  // ---- R3: counters, within the agent's reach of the delivery point. `hits` are structure kinds the sim knows:
  //   bridge-wood (a 木 bridge in a gap), bridge-earth (a mound), w (built wood cells), e (built earth cells), stone-wood (木 stones lying there)
  const COUNTERS = [
    { agent: 'fire',  hits: ['bridge-wood', 'w', 'stone-wood'], result: 'burn' },
    { agent: 'water', hits: ['bridge-earth', 'e'],              result: 'wash' },
    { agent: 'metal', hits: ['bridge-wood', 'w', 'stone-wood'], result: 'chop' },
    { agent: 'earth', hits: ['w'],                              result: 'bury' },
  ];
  const BUILDS = ['trunk', 'ramp', 'peak', 'folk', 'lift', 'gust', 'anchor'];

  const api = { GLYPHS, OPS, RECIPES, RECIPE_LIST, WALLS, WALL_OF, FILLS, reachOf, fuse, mirrors, form, VERBS, agentOf, REACTIONS, COUNTERS, BUILDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
