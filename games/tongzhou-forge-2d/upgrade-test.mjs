// Checks for the 2D upgrade's rules (docs/upgrade/RULES-SPEC.md, TEST-SPEC.md §1-§3): deliveries, the reaction,
// counters, bearing, cliffs and sockets, lifts and gusts. Pure node. Called by sim-test.mjs; also runnable alone:
//   node upgrade-test.mjs
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
import { DT, run, S } from './bot.mjs';
const require = createRequire(import.meta.url);
const SIM = require('./sim.js');
const { World, knobs, PROFILES, consts } = SIM;
const RU = require('./rules.js');
const IS = require('./isles.js');

// ---------- helpers: small made-up isles, so each rule is tested on its own ----------
// grid(w, h, put): river at y=0, ground at y=1 (its top is y=2); put = [[char, x, y, rows, cols], ...]
export function grid(w = 40, h = 14, put = []) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  for (let x = 0; x < w; x++) { g[1][x] = '#'; g[0][x] = '~'; }
  for (const [ch, x, y, n = 1, wd = 1] of put) for (let i = 0; i < n; i++) for (let j = 0; j < wd; j++) g[y + i][x + j] = ch;
  return g.reverse().map(r => r.join(''));
}
export const iso = (map, extra = {}) => ({ id: 't', name: 'T', cn: '试', want: '林', pal: 'dusk', regrow: true, map, spawn: 2.5, pavilion: 37.5, stones: [], gems: [], glow: [], ...extra });
export function mk(L, profile) { const w = new World([L]); if (profile) w.setProfile(profile); w.load(0); const p = w.addPlayer('me'); w.drain(); return { w, p }; }
const steps = (w, n) => { const out = []; for (let i = 0; i < n; i++) { w.step(DT); out.push(...w.drain()); } return out; };
const secs = (w, t) => steps(w, Math.round(t / DT));
const has = (e, t, f) => e.some(x => x.t === t && (!f || f(x)));
// a stone lying on the ground at x (no player involved)
const lay = (w, ch, x, y = 2) => { const k = w.addStone(ch, x, y, null); k.grounded = true; return k; };
const canon = v => v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}';

export default function upgradeTests({ ok, G, isleIndex }) {
  const isle = isleIndex || (id => IS.ISLES.findIndex(L => L.id === id));

  // ================================================================ knobs and data
  G('upgrade knobs');
  {
    const tables = { REACT: SIM.REACT, VERB: SIM.VERB, BEAR: SIM.BEAR, HINT: SIM.HINT, LIFT: SIM.LIFT, GUST: SIM.GUST, CRACK: SIM.CRACK, STEAM: SIM.STEAM, ROOT: SIM.ROOT, SOCKET: SIM.SOCKET, CLIFF: SIM.CLIFF, CURRENT: SIM.CURRENT };
    for (const [name, T] of Object.entries(tables)) ok(T && PROFILES.every(p => T.profiles && p in T.profiles), name + ': a value set for relaxed, standard and strict');
    for (const name of PROFILES) {
      const k = knobs(name);
      ok(['rx', 'vb', 'br', 'ht', 'lf', 'gs', 'ck', 'sm', 'rt', 'sk', 'cf', 'cu'].every(key => Object.isFrozen(k[key]) && !('profiles' in k[key])), name + ': every new group is frozen with no profile table inside');
    }
    ok(knobs('relaxed').rx.dur > knobs('standard').rx.dur && knobs('strict').rx.dur < knobs('standard').rx.dur, 'REACT.dur: longer relaxed, shorter strict');
    ok(knobs('standard').rx.dur === 0.8 && knobs('standard').rx.mode === 'new', 'REACT: 0.8 s, the new rule is the default');
    ok(knobs('strict').vb.on === false && knobs('standard').vb.on === true, 'VERB.on: off only in strict');
    ok(knobs('relaxed').br.stackMax === 4 && knobs('standard').br.stackMax === 3 && knobs('strict').br.stackMax === 2, 'BEAR.stackMax 4 / 3 / 2');
    ok(PROFILES.every(p => knobs(p).br.inert === 'slide'), 'BEAR.inert does not depend on the profile');
    ok(knobs('strict').ht.mode === 'off' && knobs('standard').ht.mode === 'glow' && knobs('relaxed').ht.radius === 4, 'HINT: arrow relaxed, glow standard, off strict');
    ok(knobs('relaxed').ck.window === 9 && knobs('strict').sm.t === 2 && knobs('relaxed').lf.t === 5, 'CRACK, STEAM, LIFT profile values');
  }

  G('upgrade data');
  {
    const bearing = Object.keys(RU.GLYPHS).filter(c => RU.GLYPHS[c].bear).sort().join('');
    ok(bearing === [...'木林森土田山人从众石'].sort().join(''), 'the bearing glyphs are exactly 木 林 森 土 田 山 人 从 众 石 (' + bearing + ')');
    for (const ch of '口十日月水火金云风雨') ok(!RU.GLYPHS[ch].bear, ch + ' is inert');
    ok(Object.values(RU.GLYPHS).every(g => !g.build || RU.BUILDS.includes(g.build)), 'every build kind is a known one');
    ok(RU.GLYPHS['木'].build === 'trunk' && RU.GLYPHS['木'].h === 3 && RU.GLYPHS['林'].h === 5 && RU.GLYPHS['森'].h === 7, '木 林 森 build a trunk 3 / 5 / 7');
    ok(RU.GLYPHS['土'].h === 2 && RU.GLYPHS['田'].h === 3 && RU.GLYPHS['山'].h === 5 && RU.GLYPHS['山'].build === 'peak', '土 田 build ramps 2 / 3, 山 a peak 5');
    for (const ch of '金云风石山雨') ok(RU.GLYPHS[ch] && RU.GLYPHS[ch].py && RU.GLYPHS[ch].en, ch + ': a glyph with pinyin and meaning');
    ok(RU.fuse('⿱', '云', '水') === '雨', '云 on 水 makes 雨');
    ok(RU.reachOf(RU.GLYPHS['雨']) === 2.6, '雨 reaches 2.6');
    const chars = new Set(Object.values(RU.WALL_OF));
    for (const r of RU.REACTIONS) ok(RU.WALL_OF[r.target] || r.target === 'W', 'reaction row targets a known cell: ' + r.target + ' ' + r.agent);
    ok(RU.REACTIONS.every(r => ['fire', 'water', 'light', 'metal', 'earth', 'wood'].includes(r.agent) && r.modes.every(m => ['throw', 'set', 'verb'].includes(m))), 'every reaction row has a known agent and modes');
    ok(RU.REACTIONS.filter(r => r.modes.includes('verb')).every(r => RU.VERBS[r.agent]), 'a verb mode needs a verb for that agent');
    ok(chars.size >= 7, 'removable cells: ' + [...chars].join(' '));
    // the agents: each family's glyphs
    ok([...'水沐淋雨'].every(c => RU.agentOf(RU.GLYPHS[c]) === 'water') && [...'火炎焚赤灶'].every(c => RU.agentOf(RU.GLYPHS[c]) === 'fire'), 'water and fire families');
    ok([...'日月明昌朋好杲早'].every(c => RU.agentOf(RU.GLYPHS[c]) === 'light') && RU.agentOf(RU.GLYPHS['金']) === 'metal', 'light family, and 金 is metal');
  }

  // ================================================================ R4 bearing
  G('bearing');
  {
    const L = iso(grid());
    // a stone resting on `under` (or the ground), settled where it stands
    const stack = (w, chs, x = 10.5) => { const out = []; let y = 2, under = null; for (const ch of chs) { const k = lay(w, ch, x, y); k.support = under; out.push(k); under = k; y += consts.SH ? 0.9 : 0.9; } return out; };
    const dropOn = (w, p, x, y) => { p.x = x; p.y = y; p.vy = -2; p.vx = 0; p.grounded = false; p.support = null; p.slide = null; };
    {
      const { w, p } = mk(L);
      const [a] = stack(w, ['口']);
      dropOn(w, p, 10.5, 3.2);
      const e = secs(w, 0.6);
      ok(p.grounded && p.support === a && !has(e, 'slide'), '(a) a 口 on the ground can be stood on');
    }
    {
      const { w, p } = mk(L);
      const [, b] = stack(w, ['木', '口']);
      ok(w.levelOf(b) === 2 && !w.canStand(b), '(b) 口 on 木 is level 2 and cannot hold you');
      dropOn(w, p, 10.5, 4.2);
      const e = secs(w, 1);
      ok(has(e, 'slide', x => x.ch === '口'), '(b) landing on it: a slide event naming 口');
      ok(p.support !== b && p.x !== 10.5, '(b) you do not end up standing on it (x ' + p.x.toFixed(2) + ')');
      ok(p.y < 3, '(b) you slid down to the ground (y ' + p.y.toFixed(2) + ')');
    }
    {
      // the bearing stone on an inert one can be stood on
      const { w, p } = mk(L);
      const [a, b] = stack(w, ['口', '木']);
      ok(w.canStand(b) && w.canStand(a), '(b2) 木 on 口 may be stood on (木 bears)');
      dropOn(w, p, 10.5, 4.2);
      secs(w, 0.5);
      ok(p.grounded && p.support === b, '(b2) and you do');
    }
    {
      // stackMax: four 人 in a column
      for (const [prof, standsOn4] of [['standard', false], ['relaxed', true]]) {
        const { w, p } = mk(L, prof);
        const col = stack(w, ['人', '人', '人', '人']);
        ok(w.canStand(col[2]) === true && w.canStand(col[3]) === standsOn4, '(d) ' + prof + ': stackMax ' + w.br.stackMax + ': the 4th 人 ' + (standsOn4 ? 'holds' : 'does not hold'));
      }
    }
    {
      // (e) BEAR.inert = 'solid' is the old rule
      const { w, p } = mk(L);
      w.setBearing('solid');
      const [, b] = stack(w, ['木', '口']);
      dropOn(w, p, 10.5, 4.2);
      const e = secs(w, 0.5);
      ok(w.canStand(b) && p.grounded && p.support === b && !has(e, 'slide'), '(e) inert "solid": every stone is a step again');
      ok(new World([L]).br.inert === 'slide', '(e) the default is slide');
      const B = new World([L]); B.restore(w.snapshot());
      ok(B.br.inert === 'solid', '(e) the A/B mode travels in a snapshot');
    }
    {
      // stacking to forge still works (the grammar is unchanged): 十 set on 口 on the ground makes 古
      const { w, p } = mk(iso(grid(), { stones: [['口', 10.5], ['十', 14.5]] }));
      const kou = w.stones[0], shi = w.stones[1];
      w.holdStone(p, shi); p.x = 10.5; p.y = 2.9; p.grounded = true; p.support = kou; p.face = -1;
      ok(w.launch(p).mode === 'stack', 'standing on a 口 on the ground: ON TOP is offered');
      w.act(p);
      ok(has(secs(w, 0.8), 'forge', x => x.ch === '古'), 'and 十 on 口 forges 古 (stacking to forge is unchanged)');
    }
  }

  // ================================================================ R1 deliveries
  G('deliveries');
  {
    // T1.1: no passive solve. On every isle, carrying or leaving beside each wall any character at all changes nothing.
    let walls = 0, checks = 0;
    for (const [li, Li] of IS.ISLES.entries()) {
      const { w, p } = mk({ ...Li });
      w.load(li); w.drain();
      const me = w.players.get('me');
      for (const m of w.hedges) {
        for (const ch of Object.keys(RU.GLYPHS)) {
          for (const how of ['carry', 'lie']) {
            const v0 = w.cellsV;
            const k = w.addStone(ch, 0, 5, null);
            if (!k) continue;
            const side = m.x0 > w.w / 2 ? -1 : 1, x = side < 0 ? m.x0 - 0.7 : m.x1 + 0.7;
            me.x = x; me.y = w.groundTop(x, w.h); me.grounded = true; me.support = SIM.STATIC; me.vx = 0; me.stun = 0;
            if (how === 'carry') { w.holdStone(me, k); } else { k.x = x + side * -0.6 * 0 + (side < 0 ? -0.9 : 0.9); k.y = w.groundTop(k.x, w.h); k.grounded = true; k.vx = k.vy = 0; }
            const e = steps(w, 12);
            checks++;
            if (w.cellsV !== v0 || has(e, 'react.start') || has(e, 'burn') || has(e, 'douse') || has(e, 'dispel')) { ok(false, 'T1.1 ' + Li.id + ': ' + ch + ' ' + how + 'ed beside ' + m.wall + ' changed the isle'); }
            if (me.hold === k) { me.hold = null; }
            w.consume(k); w.drain();
          }
        }
        walls++;
      }
    }
    ok(walls >= 13 && checks > 1000, 'T1.1 no passive solve: every character, carried and lying, beside all ' + walls + ' walls of all isles: nothing changes (' + checks + ' trials)');
  }
  {
    const L = iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['水', 22.8], ['日', 30.5]] });
    // T1.2 carried near: nothing, and GRAB says pour
    {
      const { w, p } = mk(L);
      const k = w.stones.find(s => s.ch === '水');
      w.holdStone(p, k); p.x = 21.7; p.y = 2; p.face = -1;
      const v0 = w.cellsV;
      const e = secs(w, 5);
      ok(w.cellsV === v0 && !has(e, 'react.start') && w.solid(20, 3), 'T1.2 carrying 水 beside the flames for 5 s: nothing happens');
      const l = w.launch(p);
      ok(l.mode === 'verb' && l.verb.cn === '泼' && l.verb.key === 'pour' && /pō/.test(l.label), 'T1.2 and GRAB says 泼 pō POUR (' + l.label + ')');
    }
    // T1.3 lying near: nothing
    {
      const { w } = mk(L);
      const e = secs(w, 5);
      ok(w.stones.some(s => s.ch === '水' && s.x === 22.8) && !has(e, 'react.start') && w.solid(20, 3), 'T1.3 a 水 stone lying beside the flames: nothing (5 s)');
    }
    // T1.4 throw delivers; the stone is spent and regrows
    {
      const { w, p } = mk(L);
      const k = w.stones.find(s => s.ch === '水'); const sp = k.spring;
      w.holdStone(p, k); p.x = 24.5; p.y = 2; p.face = -1; w.setInput('me', -1, false);
      ok(w.launch(p).mode === 'toss', 'T1.4 beyond reach, walking: THROW');
      w.act(p);
      w.setInput('me', 0, false);
      const e = secs(w, 2);
      const st = e.find(x => x.t === 'react.start'), dn = e.find(x => x.t === 'react.done');
      ok(st && dn && st.kind === 'flame' && st.ch === '水' && dn.result === 'clear' && dn.spent === true, 'T1.4 a thrown 水 lands by the flames: react.start then react.done (clear, spent)');
      ok(!w.solid(20, 3) && !w.solid(20, 5), 'T1.4 the flames are gone');
      ok(!w.stones.includes(k) && sp.stone === null, 'T1.4 the stone is spent');
      const e2 = secs(w, consts.REGROW + 0.5);
      ok(has(e2, 'regrow', x => x.ch === '水'), 'T1.4 and grows back at its spring');
    }
    // T1.5 falls short
    {
      const { w, p } = mk(L);
      const k = w.stones.find(s => s.ch === '水');
      w.holdStone(p, k); p.x = 28; p.y = 2; p.face = -1; w.setInput('me', 0, false);
      w.act(p);
      const e = secs(w, 2.5);
      ok(!has(e, 'react.start') && w.solid(20, 3) && w.stones.includes(k) && k.x > 22.5, 'T1.5 a throw that lands too far away: no reaction, the stone lies there (x ' + k.x.toFixed(2) + ')');
    }
    // T1.6 set delivers
    {
      const { w, p } = mk(L);
      const k = w.stones.find(s => s.ch === '水');
      w.holdStone(p, k); p.x = 22.4; p.y = 2; p.face = -1; w.setInput('me', 0, false);
      // beside the flames, out of verb reach? it is in reach, so use place by blocking verb
      const l = w.launch(p);
      ok(l.mode === 'verb', 'T1.6 in reach, GRAB offers the verb');
      w.setBearing(null);
      const w2 = mk(L); const k2 = w2.w.stones.find(s => s.ch === '水');
      w2.w.holdStone(w2.p, k2); w2.p.x = 22.4; w2.p.y = 2; w2.p.face = -1;
      w2.w.vb = Object.freeze({ ...w2.w.vb, on: false });       // strict profile: no verb button
      ok(w2.w.launch(w2.p).mode === 'place', 'T1.6 (no verb) SET DOWN');
      w2.w.act(w2.p);
      const e = secs(w2.w, 2);
      ok(has(e, 'react.done', x => x.result === 'clear') && !w2.w.solid(20, 3), 'T1.6 setting 水 down beside the flames puts them out');
    }
    // T1.7 verb: wind-up, then reaction, stone spent at the end
    {
      const { w, p } = mk(L);
      const k = w.stones.find(s => s.ch === '水');
      w.holdStone(p, k); p.x = 21.7; p.y = 2; p.face = -1;
      w.press('me', 'grab');
      const e0 = steps(w, 1);
      const st = e0.find(x => x.t === 'react.start');
      ok(st && st.mode === 'verb' && Math.abs(st.wind - 0.4) < 1e-9, 'T1.7 the verb starts a reaction with a 0.4 s wind-up');
      ok(p.hold === k && w.solid(20, 3), 'T1.7 the stone stays in hand and the wall stands during the wind-up');
      ok(w.launch(p).mode === 'none', 'T1.7 and GRAB is busy until it is done');
      const e1 = secs(w, 0.4 + 0.8 - 0.1);
      ok(!has(e1, 'react.done') && p.hold === k, 'T1.7 not done early');
      const e2 = secs(w, 0.3);
      ok(has(e2, 'react.done') && !p.hold && !w.solid(20, 3), 'T1.7 done at wind-up + 0.8 s; the stone is spent (hands empty), flames gone');
    }
    // T1.8 busy
    {
      const { w, p } = mk(L);
      const k = lay(w, '水', 22.4), k2 = lay(w, '水', 22.6);
      ok(w.deliver(k, 'set', 'me') === true, 'T1.8 the first delivery starts');
      const e = [];
      ok(w.deliver(k2, 'set', 'me') === false, 'T1.8 a second to the same wall is refused');
      e.push(...w.drain());
      ok(has(e, 'react.refused', x => x.why === 'busy') && !k2.committed, 'T1.8 refused as busy, and the second stone is not spent');
      secs(w, 1.2); w.drain();
      ok(w.stones.includes(k2) && !w.stones.includes(k), 'T1.8 the first was spent, the second still lies there');
    }
    // T1.9 regrown stone near a wall does nothing
    {
      const L2 = iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['水', 22.4]] });
      const { w } = mk(L2);
      const k = w.stones[0];
      w.consume(k);
      const e = secs(w, consts.REGROW + 1);
      ok(has(e, 'regrow') && !has(e, 'react.start') && w.solid(20, 3), 'T1.9 a spring that regrows a 水 beside the flames: nothing');
    }
    // T1.10 written beside a wall
    {
      const L3 = iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['木', 30.5]], write: ['水'] });
      const { w, p } = mk(L3);
      p.x = 21.7; p.y = 2; p.face = -1;
      const r = w.write('me', '水');
      const e = secs(w, 2);
      ok(r.ok && p.hold && p.hold.ch === '水' && !has(e, 'react.start') && w.solid(20, 3), 'T1.10 writing 水 beside the flames: it is in your hand, nothing happens until you act');
    }
    // a thrown stone that floats home from the river is not a delivery at home
    {
      const { w, p } = mk(iso(grid(40, 14, [['F', 6, 2, 4]]), { stones: [['水', 30.5]] }));
      const k = w.stones[0];
      w.holdStone(p, k); p.x = 34.55; p.y = 2; p.face = 1; w.setInput('me', 1, false);
      w.act(p);
      ok(k.dlv && k.dlv.mode === 'throw', 'a thrown stone carries its delivery');
      w.returnStone(k, 'fell');
      ok(k.dlv === null, 'returnStone clears it (a stone that floats home delivers nothing)');
      w.holdStone(p, k);
      ok(k.dlv === null, 'and holding a stone clears it');
    }
    // wrong answers
    {
      const { w, p } = mk(iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['火', 22.4]] }));
      const k = w.stones[0];
      const ok1 = w.deliver(k, 'set', 'me');
      const e = w.drain();
      ok(!ok1 && has(e, 'react.refused', x => x.why === 'wrong' && x.wall === 'flame') && w.stones.includes(k) && w.solid(20, 3), '火 set beside flames: refused as wrong, nothing spent');
    }
    // the goal stone reacts but is not spent
    {
      const { w, p } = mk(iso(grid(40, 14, [['S', 20, 2, 4]]), { want: '日', stones: [] }));
      const k = lay(w, '日', 21.4);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1);
      ok(has(e, 'react.done', x => x.result === 'clear' && x.spent === false) && w.stones.includes(k) && !w.solid(20, 3), 'the isle\'s goal stone clears a wall and is not spent (it must still be offered)');
    }
    // legacy mode
    {
      const { w, p } = mk(iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['水', 22.4]] }));
      w.rx = Object.freeze({ ...w.rx, mode: 'legacy' });
      const e = secs(w, 0.2);
      ok(has(e, 'douse') && !w.solid(20, 3), "REACT.mode 'legacy' keeps the old passive rule (for bisecting)");
    }
  }

  // ================================================================ R2 the reaction
  G('reaction');
  {
    const L = iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [] });
    for (const prof of PROFILES) {
      const { w } = mk(L, prof);
      const k = lay(w, '水', 22.4);
      w.deliver(k, 'set', 'me');
      let t0 = null, t1 = null, n = 0;
      for (let i = 0; i < 200 && t1 === null; i++) { w.step(DT); n++; for (const e of w.drain()) { if (e.t === 'react.start') t0 = n; if (e.t === 'react.done') t1 = n; } }
      const d = w.rx.dur;
      ok(t1 !== null && Math.abs((t1 - (t0 || 0)) * DT - d) < 2 * DT, 'T2.1 ' + prof + ': react.done comes ' + d + ' s after start (' + (((t1 || 0) - (t0 || 0)) * DT).toFixed(3) + ')');
    }
    // T2.2 stops hurting at start, still solid until done
    {
      const { w, p } = mk(L);
      const k = lay(w, '水', 22.4);
      w.deliver(k, 'set', 'me');
      p.x = 21.4; p.y = 2; p.face = -1;
      w.setInput('me', -1, false);
      const e = secs(w, 0.6);
      ok(!has(e, 'ouch') && p.x >= 21.29 && w.solid(20, 3), 'T2.2 touching the flames during the reaction does not hurt, and they still block (x ' + p.x.toFixed(2) + ')');
      const e2 = secs(w, 0.5);
      ok(!w.solid(20, 3), 'T2.2 gone at the end');
    }
    // progress
    {
      const { w } = mk(L);
      const k = lay(w, '水', 22.4);
      w.deliver(k, 'set', 'me');
      secs(w, 0.4);
      const r = w.reacts[0];
      ok(r && Math.abs(w.reactProgress(r) - 0.5) < 0.05, 'the sim advances progress (0.5 half way): ' + (r && w.reactProgress(r).toFixed(2)));
    }
    // T2.3 attribution
    {
      const { w, p } = mk(L);
      const k = lay(w, '水', 22.4);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1.2);
      const s = e.find(x => x.t === 'react.start'), d = e.find(x => x.t === 'react.done');
      ok(s && d && s.ch === '水' && d.ch === '水' && d.kind === 'flame' && d.by === 'me' && typeof d.x === 'number', 'T2.3 start and done carry ch, kind, by, x, y');
    }
    // T2.4 snapshot in the middle of a reaction
    {
      const A = mk(L).w;
      const k = lay(A, '水', 22.4);
      A.deliver(k, 'set', 'me');
      secs(A, 0.4);
      const B = new World([L]); B.restore(JSON.parse(JSON.stringify(A.snapshot())));
      ok(canon(B.snapshot()) === canon(A.snapshot()) && B.reacts.length === 1 && Math.abs(B.reactProgress(B.reacts[0]) - A.reactProgress(A.reacts[0])) < 1e-9, 'T2.4 a restored world has the same reaction at the same progress');
      let same = true, doneA = false, doneB = false;
      for (let i = 0; i < 70; i++) { A.step(DT); B.step(DT); if (has(A.drain(), 'react.done')) doneA = true; if (has(B.drain(), 'react.done')) doneB = true; if (canon(A.snapshot()) !== canon(B.snapshot())) same = false; }
      ok(same && doneA && doneB && B.cells.map(r => r.join('')).join() === A.cells.map(r => r.join('')).join(), 'T2.4 both finish together and the grids match bit for bit');
    }
  }

  // ================================================================ R3 counters and cost
  G('counters');
  {
    const gap = (cx0, n) => grid(40, 14, []).map((r, i, a) => i === a.length - 2 ? r.slice(0, cx0) + '_'.repeat(n) + r.slice(cx0 + n) : r);
    // a wooden bridge: 木 dropped into a three-cell gap; then the fire
    const bridged = (extra = {}) => {
      const { w, p } = mk(iso(gap(10, 3), extra));
      const k = lay(w, '木', 11.5, 2.0); k.y = 2.4; k.grounded = false; k.vy = -1;
      secs(w, 0.5);
      return { w, p };
    };
    {
      const { w } = bridged();
      ok(w.bridges.length === 1 && w.solid(11, 1), 'setup: a wooden bridge');
      const k = lay(w, '火', 14.2);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'collateral', x => /bridge/.test(x.what) && x.result === 'burn') && !w.solid(11, 1) && w.cell(11, 1) === '_' && w.bridges.length === 0, '3.2 火 set near a 木 bridge burns it: the cells go back to a gap');
      ok(has(e, 'react.done', x => x.kind === 'collateral' && x.spent === true), '3.2 and the 火 is spent');
    }
    {
      const { w } = bridged();
      const k = lay(w, '火', 18.5);
      w.deliver(k, 'set', 'me'); secs(w, 1.2);
      ok(w.solid(11, 1), '3.2 火 set far from the bridge leaves it');
    }
    {
      const { w } = bridged();
      const k = lay(w, '金', 14.2);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'collateral', x => x.result === 'chop') && !w.solid(11, 1), '3.2 金 set beside a wooden bridge chops it');
    }
    {
      // an earth mound: 土 dropped in a two-cell gap; water washes it
      const { w } = mk(iso(gap(10, 2)));
      const k = lay(w, '土', 10.9, 2.4); k.grounded = false; k.vy = -1;
      secs(w, 0.5);
      ok(w.bridges.length === 1 && w.bridges[0].el === 'earth' && w.solid(10, 1), 'setup: a mound');
      const wk = lay(w, '水', 13.2);
      w.deliver(wk, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'collateral', x => x.result === 'wash') && !w.solid(10, 1), '3.2 水 beside an earth mound washes it away');
      const { w: w2 } = mk(iso(gap(10, 2)));
      const k2 = lay(w2, '土', 10.9, 2.4); k2.grounded = false; k2.vy = -1; secs(w2, 0.5);
      const f = lay(w2, '火', 13.2); w2.deliver(f, 'set', 'me'); secs(w2, 1.2);
      ok(w2.solid(10, 1), '3.2 fire does not wash a mound');
    }
    {
      // 土 smothers flames
      const { w } = mk(iso(grid(40, 14, [['F', 20, 2, 4]])));
      const k = lay(w, '土', 22.2);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'react.done', x => x.result === 'clear') && !w.solid(20, 3), '3.2 土 set beside flames smothers them (the other answer)');
    }
    {
      // fire on thorns, burning a gate with metal / fire; fire alone beside a gate near a bridge burns the bridge too
      const { w } = mk(iso(grid(40, 14, [['D', 20, 2, 3]])));
      const k = lay(w, '金', 21.5);
      w.deliver(k, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'react.done', x => x.kind === 'gate' && x.result === 'clear') && !w.solid(20, 3), '3.3 金 chops a wooden gate');
      const { w: w2 } = mk(iso(grid(40, 14, [['D', 20, 2, 3]])));
      const f = lay(w2, '火', 21.5); w2.deliver(f, 'set', 'me');
      ok(has(secs(w2, 1.2), 'react.done', x => x.kind === 'gate') && !w2.solid(20, 3), '3.3 火 burns a wooden gate too');
      const { w: w3 } = mk(iso(grid(40, 14, [['D', 20, 2, 3]])));
      const wt = lay(w3, '水', 21.5);
      ok(w3.deliver(wt, 'set', 'me') === false && w3.solid(20, 3), '3.3 水 does nothing to a gate');
    }
    {
      // iron bars melt with fire; metal cannot
      const { w } = mk(iso(grid(40, 14, [['M', 20, 2, 3]])));
      const m = lay(w, '金', 21.5);
      ok(w.deliver(m, 'set', 'me') === false && w.solid(20, 3), '3.3 金 cannot cut iron bars');
      const f = lay(w, '火', 21.9);
      w.deliver(f, 'set', 'me');
      ok(has(secs(w, 1.2), 'react.done', x => x.kind === 'bars') && !w.solid(20, 3), '3.3 火 melts iron bars');
    }
    {
      // boulder: fire then water cracks it; alone each does not; outside the window it does not
      const mkb = () => mk(iso(grid(40, 14, [['R', 20, 2, 2]])));
      const act = (w, ch, x) => { const k = lay(w, ch, x); w.deliver(k, 'set', 'me'); return secs(w, 1.0); };
      {
        const { w } = mkb();
        const e1 = act(w, '火', 22.0);
        ok(has(e1, 'react.done', x => x.result === 'scorch') && w.solid(20, 2) && w.hedges[0].scorch > 5, '3.2 火 on a boulder only scorches it');
        const e2 = act(w, '水', 22.1);
        ok(has(e2, 'react.done', x => x.result === 'crack') && !w.solid(20, 2), '3.2 then 水 within the window cracks it');
      }
      {
        const { w } = mkb();
        act(w, '水', 22.0);
        ok(w.solid(20, 2) && w.hedges[0].wet > 0, '3.2 水 alone only wets it');
      }
      {
        const { w } = mkb();
        act(w, '火', 22.0);
        secs(w, w.ck.window + 0.5);
        act(w, '水', 22.1);
        ok(w.solid(20, 2), '3.2 水 after the window has closed does nothing (it is cold again)');
      }
      {
        const { w } = mkb();
        act(w, '水', 22.0);
        act(w, '火', 22.1);
        ok(w.solid(20, 2), '3.2 water first, then fire, is not thermal shock either');
      }
      {
        // roots: 木 set at its foot splits it after ROOT.t
        const { w } = mkb();
        const k = lay(w, '木', 21.6);
        w.deliver(k, 'set', 'me');
        const e = secs(w, 4.5);
        ok(has(e, 'react.start', x => x.kind === 'boulder' && x.result === 'root') && w.solid(20, 2), '3.2 木 at a boulder\'s foot takes root, slowly');
        ok(has(secs(w, 1), 'react.done', x => x.result === 'root') && !w.solid(20, 2), '3.2 and splits it after ROOT.t (5 s)');
      }
    }
    {
      // embers: steam crossing, then it reverts; earth covers for good
      const { w, p } = mk(iso(grid(40, 14, [['L', 20, 2, 1, 4]])));
      p.x = 19.5; p.y = 2; p.grounded = true; p.face = 1; w.setInput('me', 1, false);
      const e0 = secs(w, 0.5);
      ok(has(e0, 'ouch', x => x.wall === 'embers'), '3.3 walking into embers throws you back');
      const k = lay(w, '水', 18.6);
      w.setInput('me', 0, false); secs(w, 0.4);
      w.deliver(k, 'set', 'me');
      const e1 = secs(w, 1.0);
      ok(has(e1, 'react.done', x => x.result === 'steam') && w.steams.length === 1 && w.solid(20, 2) === false, '3.3 水 on embers makes a steam crossing');
      p.x = 19.2; p.y = 2; p.stun = 0; p.vx = 0; w.setInput('me', 1, false);
      const e2 = secs(w, 0.8);
      ok(!has(e2, 'ouch') && p.x > 20.2, '3.3 you can walk through it while it steams (x ' + p.x.toFixed(2) + ')');
      w.setInput('me', 0, false);
      secs(w, w.sm.t + 0.5);
      ok(w.steams.length === 0, '3.3 the steam is gone after STEAM.t');
      p.x = 21.2; p.y = 2; p.stun = 0; w.setInput('me', -1, false);
      ok(has(secs(w, 0.5), 'ouch', x => x.wall === 'embers'), '3.3 and the embers hurt again');
      const { w: w2 } = mk(iso(grid(40, 14, [['L', 20, 2, 1, 4]])));
      const c = lay(w2, '土', 18.8); w2.deliver(c, 'set', 'me'); secs(w2, 1.0);
      ok([20, 21, 22, 23].every(x => w2.cell(x, 2) === '.'), '3.3 土 covers embers for good');
    }
    {
      // a current carries stones, but not 石; 土 dams it
      const { w } = mk(iso(grid(40, 14, [['W', 15, 2, 3, 6]])));
      const a = lay(w, '口', 19.5), b = lay(w, '石', 17.5);
      secs(w, 2);
      ok(a.x < 19 && b.x === 17.5, '3.3 a current carries a loose stone downstream; 石 stays (x ' + a.x.toFixed(2) + ' / ' + b.x.toFixed(2) + ')');
      const d = lay(w, '土', 16.0);
      const { w: w2 } = mk(iso(grid(40, 14, [['W', 15, 2, 3, 6]])));
      const dd = lay(w2, '土', 21.9);
      w2.deliver(dd, 'set', 'me');
      const e = secs(w2, 1.2);
      ok(has(e, 'react.done', x => x.kind === 'current' && x.result === 'dam') && w2.cell(15, 2) === 'e' && w2.solid(16, 3), '3.3 土 dams a current: a dam of earth');
      void d;
    }
    // spent: a written stone is not refunded
    {
      const { w, p } = mk(iso(grid(40, 14, [['F', 20, 2, 4]]), { stones: [['木', 30.5]], write: ['水'] }));
      p.x = 21.7; p.y = 2; p.face = -1;
      w.write('me', '水');
      const ink = p.ink;
      w.press('me', 'grab'); secs(w, 1.4);
      ok(!p.hold && !w.stones.some(s => s.ch === '水') && p.ink <= ink + 0.1 && p.ink < w.cj.ink, '3.1 a written 水 is spent and the ink is not refunded (' + p.ink.toFixed(2) + ')');
    }
    // 3.1 on a non-regrow isle a spent stone is gone for good
    {
      const { w, p } = mk(iso(grid(40, 14, [['F', 20, 2, 4]]), { regrow: false, stones: [['水', 22.4]] }));
      const k = w.stones[0];
      w.deliver(k, 'set', 'me'); secs(w, 1.2);
      secs(w, 10);
      ok(!w.stones.some(s => s.ch === '水'), '3.1 no regrow: after a delivery there is no second 水');
    }
  }

  // ================================================================ R5 cliffs, sockets, builds
  G('cliffs');
  {
    // the cliff: C at x=20, H tall; a plateau right of it
    const cliffWorld = (H, extra = {}) => iso(grid(44, 16, [['C', 20, 2, H], ['#', 21, 2, H, 23]]), extra);
    {
      const { w } = mk(cliffWorld(4));
      ok(w.sockets.length === 1 && w.sockets[0].H === 4 && w.sockets[0].s === -1 && w.sockets[0].face === 20 && Math.abs(w.sockets[0].x - 19.5) < 1e-9, 'sockets are derived from the map (H ' + (w.sockets[0] && w.sockets[0].H) + ')');
      const { w: w2 } = mk(cliffWorld(2));
      ok(w2.sockets.length === 0, 'a cliff under CLIFF.min (3) has no socket');
      const { w: w3 } = mk(iso(grid(44, 16, [['C', 20, 2, 5]])));
      ok(w3.sockets.length === 2 && w3.sockets.map(s => s.s).sort().join() === '-1,1', 'a free-standing sheer wall has a socket on each side');
    }
    {
      // (a) leaps never refill on C, and a player with every leap cannot climb it
      let climbed = 0, trials = 0;
      for (const leapAt of [0, 0.3, 0.6, 1, 1.5, 2, 3]) for (const stop of [18.4, 18.9, 19.3]) for (const hold of [true, false]) {
        const { w, p } = mk(cliffWorld(4));
        p.x = 15.5; p.y = 2;
        let n = 0, leaps = 0, state = 'run';
        for (let i = 0; i < 60 * 8; i++) {
          let x = p.x < stop ? 1 : (p.x > stop + 0.4 ? -1 : 0), press = [];
          if (p.grounded) { if (p.x >= stop - 0.1 && n++ % 2 === 0) { press = ['jump']; } leaps = 0; }
          else if (p.qi > 0 && p.vy < leapAt && !p.grounded) press = ['jump'];
          w.setInput('me', x, hold || p.vy > 0);
          for (const wh of press) w.press('me', wh);
          w.step(DT); w.drain();
          if (p.y > 5.9) { climbed++; break; }
        }
        trials++;
      }
      ok(climbed === 0, '3.4a a player using every leap strategy tried (' + trials + ') cannot climb a 4-high sheer cliff (' + climbed + ' made it)');
      const { w, p } = mk(cliffWorld(4));
      p.x = 19.2; p.y = 2; p.vy = 6; p.grounded = false; p.qi = 0; p.support = null;
      const e = secs(w, 0.4);
      ok(!has(e, 'refill'), '3.4a touching a C face in the air gives no 轻功 refill');
      const { w: w2, p: p2 } = mk(iso(grid(44, 16, [['#', 20, 2, 4]])));
      p2.x = 19.2; p2.y = 2; p2.vy = 6; p2.grounded = false; p2.qi = 0; p2.support = null; p2.vx = 1;
      w2.setInput('me', 1, false);
      ok(has(secs(w2, 0.4), 'refill'), '3.4a (and plain rock # does refill it)');
    }
    // (b) each build, and a plain-jump climb
    const builds = [['木', 3], ['林', 5], ['森', 7], ['土', 2], ['田', 3], ['山', 5]];
    for (const [ch, H] of builds) {
      const hh = Math.max(H, 3);               // the smallest cliff is 3: a 土 (h2) cannot answer it fully, tested below
      const Hc = ch === '土' ? 3 : H;
      const { w, p } = mk(cliffWorld(Hc));
      const k = lay(w, ch, 19.5);
      const sk = w.sockets[0];
      const r = w.deliver(k, 'set', 'me');
      const e = w.drain();
      const b = w.built[0];
      ok(r && b && b.build === RU.GLYPHS[ch].build && has(e, 'build', x => x.ch === ch), '3.4b ' + ch + ' (' + RU.GLYPHS[ch].build + ') set at a socket builds');
      ok(!w.stones.includes(k), '3.4b ' + ch + ' is spent as the structure');
      if (ch === '土' || (ch === '木' && false)) continue;
      // geometry: each next ledge is at most 1 higher and at most 2 columns away
      if (b.build === 'trunk') {
        const L = b.cells.slice().sort((a, c) => a[1] - c[1]);
        ok(L.length === Math.min(RU.GLYPHS[ch].h, Hc) && L.every((c, i) => i === 0 ? c[1] === sk.y : c[1] - L[i - 1][1] === 1 && Math.abs(c[0] - L[i - 1][0]) <= 2), '3.4b ' + ch + ': ledges one cell higher each and within two cells');
        ok(L.every(c => !L.some(o => o !== c && o[0] === c[0])), '3.4b ' + ch + ': no ledge above another (nothing to bump your head on)');
        ok(b.trunk && b.trunk.n === L.length, '3.4b ' + ch + ': the trunk is recorded for the art');
      }
      // a scripted player with no leaps climbs it
      p.x = 12.5; p.y = 2;
      const top = sk.y + Hc;
      let reached = false;
      const ledges = (b.cells || []).filter(c => !b.cells.some(o => o[0] === c[0] && o[1] === c[1] + 1)).map(c => [c[0] + 0.5, c[1] + 1]);
      const climbPlan = [];
      if (b.build === 'trunk') { for (const l of ledges.sort((a, c) => a[1] - c[1])) climbPlan.push(l); }
      else { for (const l of [...new Set(ledges.map(l => l.join()))].map(s => s.split(',').map(Number)).sort((a, c) => a[1] - c[1] || a[0] - c[0])) climbPlan.push(l); }
      // generic: steer at the nearest higher reachable standing spot; press JUMP when grounded and the next spot is close
      const spots = [...new Set(ledges.map(l => l.join()))].map(s => s.split(',').map(Number));
      let goal = null, idle = 0;
      for (let i = 0; i < 60 * 40 && !reached; i++) {
        p.qi = 0;                                  // plain jumps only: no 轻功
        let x = 0, jump = false, press = [];
        if (p.grounded) {
          // the lowest spot above the feet that a jump can reach (<= 1.1 higher, <= 2.2 across)
          const cands = spots.filter(([sx, sy]) => sy > p.y + 0.05 && sy - p.y <= 1.1 && Math.abs(sx - p.x) <= 2.4).sort((a, c) => c[1] - a[1] || Math.abs(a[0] - p.x) - Math.abs(c[0] - p.x));
          const plateau = p.x >= 20.4 && p.y >= top - 0.1;
          if (plateau) { reached = true; break; }
          if (!cands.length && Math.abs(19.5 - p.x) > 0.3 && p.y < top - 0.1 && p.x < 20) { goal = null; x = p.x < 12.5 ? 1 : 1; }
          if (cands.length) {
            goal = cands[0];
            const dx = goal[0] - p.x;
            if (Math.abs(dx) > 0.2 && (Math.abs(dx) < 1.0 || Math.abs(dx) > 1.0)) { x = Math.sign(dx); }
            if (Math.abs(dx) <= 2.4 && idle++ > 3) { jump = true; press = ['jump']; }
          } else if (p.y >= top - 0.1) x = 1;
          else x = 1;
        } else if (goal) { const dx = goal[0] - p.x; x = Math.abs(dx) < 0.15 ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / 0.5 + 0.2); jump = p.vy > 0; }
        if (p.grounded && !press.length) idle = Math.max(idle, 0);
        w.setInput('me', x, jump || (!p.grounded && p.vy > 0));
        for (const wh of press) { w.press('me', wh); idle = 0; }
        w.step(DT); w.drain();
        if (p.x >= 20.4 && p.y >= top - 0.1 && p.grounded) reached = true;
      }
      ok(reached, '3.4b ' + ch + ' (cliff ' + Hc + '): a player with plain jumps only climbs the ' + b.build + ' to the top (at ' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ')');
      void hh;
    }
    {
      // 土 (h2) at a 3-high cliff builds a ramp that falls short: a taller glyph is the answer
      const { w, p } = mk(cliffWorld(3));
      const k = lay(w, '土', 19.5);
      w.deliver(k, 'set', 'me');
      const e = w.drain();
      ok(has(e, 'build', x => x.h === 2 && x.cliff === 3), '3.4b 土 (2 high) on a 3-high cliff builds a short ramp: it takes a 田');
      ok(w.hint(Object.assign(p, { hold: { g: RU.GLYPHS['土'] }, x: 19, y: 2 })) === null, '3.4 the hint does not point a glyph that is too short');
    }
    {
      // (c) no room: refused, stone not spent
      const { w } = mk(cliffWorld(4));
      lay(w, '口', 16.5);                      // a stone where the first ledge would go
      const k = lay(w, '林', 19.5);
      const r = w.deliver(k, 'set', 'me');
      const e = w.drain();
      ok(!r && has(e, 'build.fail', x => x.why === 'no room') && w.stones.includes(k) && w.built.length === 0, '3.4c a build with no room is refused and the stone is not spent');
      const { w: w2 } = mk(iso(grid(44, 16, [['C', 20, 2, 4], ['#', 21, 2, 4, 23], ['#', 17, 3, 1]])));
      const k2 = lay(w2, '林', 19.5);
      w2.deliver(k2, 'set', 'me');
      ok(has(w2.drain(), 'build.fail') && w2.stones.includes(k2), '3.4c ... also when rock is in the way');
    }
    {
      // (d) a trunk burns, a ramp washes
      const { w } = mk(cliffWorld(4));
      const k = lay(w, '林', 19.5); w.deliver(k, 'set', 'me');
      ok(w.built.length === 1, 'setup: a grove trunk');
      const f = lay(w, '火', 17.0);
      w.deliver(f, 'set', 'me');
      const e = secs(w, 1.2);
      ok(has(e, 'collateral', x => /trunk/.test(x.what) && x.result === 'burn') && w.built.length === 0 && w.cell(17, 2) === '.', '3.4d 火 beside a trunk burns it (the cells are gone)');
      const { w: w2 } = mk(cliffWorld(3));
      const t = lay(w2, '田', 19.5); w2.deliver(t, 'set', 'me');
      const wt = lay(w2, '水', 16.8); w2.deliver(wt, 'set', 'me');
      const e2 = secs(w2, 1.2);
      ok(has(e2, 'collateral', x => /ramp/.test(x.what) && x.result === 'wash') && w2.built.length === 0, '3.4d 水 beside a ramp washes it away');
      const { w: w3 } = mk(cliffWorld(3));
      const t3 = lay(w3, '田', 19.5); w3.deliver(t3, 'set', 'me');
      const f3 = lay(w3, '火', 16.8); w3.deliver(f3, 'set', 'me'); secs(w3, 1.2);
      ok(w3.built.length === 1, '3.4d fire does not hurt an earth ramp');
      const { w: w4 } = mk(cliffWorld(5));
      const s4 = lay(w4, '山', 19.5); w4.deliver(s4, 'set', 'me');
      const f4 = lay(w4, '火', 17.0), w4b = lay(w4, '水', 16.4);
      w4.deliver(f4, 'set', 'me'); secs(w4, 1.2); w4.deliver(w4b, 'set', 'me'); secs(w4, 1.2);
      ok(w4.built.length === 1, '3.4d a peak neither burns nor washes');
    }
    {
      // earth buries a trunk
      const { w } = mk(cliffWorld(4));
      const k = lay(w, '林', 19.5); w.deliver(k, 'set', 'me');
      const d = lay(w, '土', 16.8); w.deliver(d, 'set', 'me');
      ok(has(secs(w, 1.2), 'collateral', x => x.result === 'bury') && w.built.length === 0, '3.2 土 set at the foot of a trunk buries it');
    }
    {
      // (e) a 3-high # column is passable with a jump and the 轻功 leaps a person has (the bot's S.go)
      const { w, p } = mk(iso(grid(44, 16, [['#', 20, 2, 3]])));
      p.x = 14; p.y = 2;
      const r = run(w, 'me', [S.go(26)], { max: 60 * 12 });
      ok(r.ok && p.x > 25.5, '3.4e a 3-high # column can still be crossed (a jump, a leap and a nudge)');
    }
    {
      // hints
      const { w, p } = mk(cliffWorld(4));
      p.hold = { g: RU.GLYPHS['林'], ch: '林' }; p.x = 17; p.y = 2;
      ok(w.hint(p) && w.hint(p).H === 4, 'hint: carrying 林 within 3 cells of a 4-high socket glows it');
      p.x = 10;
      ok(w.hint(p) === null, 'hint: too far away, no glow');
      p.hold = { g: RU.GLYPHS['口'], ch: '口' }; p.x = 17;
      ok(w.hint(p) === null, 'hint: a stone that does not build never glows');
      const s = mk(cliffWorld(4), 'strict');
      s.p.hold = { g: RU.GLYPHS['林'], ch: '林' }; s.p.x = 17; s.p.y = 2;
      ok(s.w.hint(s.p) === null, 'hint: strict mode has none');
    }
  }

  // ================================================================ R6 lifts and gusts, clouds retired
  G('lifts and gusts');
  {
    {
      const { w, p } = mk(iso(grid(40, 16, [])));
      const k = lay(w, '云', 10.5);
      p.x = 10.5; p.y = 2.9; p.grounded = true; p.support = k; p.vy = 0;
      const e = steps(w, 1);
      ok(has(e, 'lift', x => x.ch === '云'), '3.5 standing on a 云 starts the lift');
      secs(w, 1);
      const y1 = p.y;
      ok(y1 > 4.9 && y1 < 5.4 && p.grounded && p.support === k, '3.5 it rises ' + w.lf.speed + ' u/s while you stand on it (y ' + y1.toFixed(2) + ' after 1 s)');
      const e2 = secs(w, w.lf.t - 1 + w.lf.down + 0.3);
      ok(has(e2, 'lift.end') && !w.stones.includes(k), '3.5 after LIFT.t it drifts down and disperses (the stone is spent)');
      ok(!p.grounded || p.y < 8, '3.5 you fall (or stand) normally after');
      const { w: w2, p: p2 } = mk(iso(grid(40, 16, [])));
      const k2 = lay(w2, '云', 10.5); p2.x = 10.5; p2.y = 2.9; p2.grounded = true; p2.support = k2;
      secs(w2, 1.2);
      p2.x += 1.2; w2.setInput('me', 1, false); secs(w2, 0.5); w2.setInput('me', 0, false);
      ok(!p2.grounded || p2.support !== k2, '3.5 you can step off at any height (y ' + p2.y.toFixed(1) + ')');
    }
    {
      // rises no higher than LIFT.max and stops under a ceiling
      const { w, p } = mk(iso(grid(40, 16, [])));
      const k = lay(w, '云', 10.5); p.x = 10.5; p.y = 2.9; p.grounded = true; p.support = k;
      secs(w, 6);
      ok(Math.max(p.y, 0) < 2.9 + 0.01 + 6.2, '3.5 never above LIFT.max (6 cells)');
      const { w: w2, p: p2 } = mk(iso(grid(40, 16, [['#', 9, 6, 1, 3]])));
      const k2 = lay(w2, '云', 10.5); p2.x = 10.5; p2.y = 2.9; p2.grounded = true; p2.support = k2;
      let top = 0; for (let i = 0; i < 60 * 3; i++) { w2.step(DT); w2.drain(); top = Math.max(top, p2.y); }
      ok(top < 4.9, '3.5 a ceiling stops the lift (top ' + top.toFixed(2) + ')');
    }
    {
      // gust: 风 set down makes a column; a player in it rises, a thrown stone floats
      const { w, p } = mk(iso(grid(40, 16, [])));
      const k = lay(w, '风', 10.5);
      w.deliver(k, 'set', 'me');
      const e = w.drain();
      ok(has(e, 'gust') && w.gusts.length === 1 && w.stones.includes(k), '3.5 a 风 stone set down raises an updraft (and stays lying there)');
      p.x = 10.5; p.y = 2.5; p.grounded = true;
      secs(w, 0.8);
      ok(p.y > 4, '3.5 a player in the column rises (y ' + p.y.toFixed(2) + ')');
      secs(w, 3);
      ok(p.y > 3 && w.gusts.length === 1, '3.5 it lasts GUST.t (still on after 3.8 s)');
      p.x = 14; p.y = 2; p.vy = 0;
      secs(w, w.gs.t);
      ok(w.gusts.length === 0, '3.5 and then it dies');
      const f = lay(w, '口', 10.5, 6); f.grounded = false; f.vy = 0;
      const { w: w2 } = mk(iso(grid(40, 16, [])));
      const g2 = lay(w2, '风', 10.5); w2.deliver(g2, 'set', 'me');
      const s2 = lay(w2, '口', 10.5, 4); s2.grounded = false; s2.vy = -3;
      let low = 10; for (let i = 0; i < 40; i++) { w2.step(DT); w2.drain(); low = Math.min(low, s2.y); }
      ok(low > 3.0, '3.5 a thrown stone floats in the column (lowest ' + low.toFixed(2) + ')');
    }
    {
      // vent
      const { w, p } = mk(iso(grid(40, 16, [['V', 10, 2]])));
      p.x = 10.5; p.y = 2; p.grounded = true;
      secs(w, 0.6);
      ok(p.y < 2.5, '3.5 a vent V without a 风 stone does nothing (y ' + p.y.toFixed(2) + ')');
      const k = lay(w, '风', 11.9);
      p.x = 10.5; p.y = 2; p.grounded = true; p.vy = 0;
      secs(w, 0.8);
      ok(p.y > 3.5, '3.5 with a 风 stone lying beside it the vent lifts (y ' + p.y.toFixed(2) + ')');
      w.consume(k);
      p.x = 10.5; p.y = 6; p.vy = 0;
      secs(w, 1);
      ok(p.y < 6, '3.5 take the stone away and it is dead again');
    }
    {
      // clouds retired
      ok(IS.ISLES.every(L => !(L.clouds && L.clouds.length)), '3.6 no isle lists clouds any more');
      const L = iso(grid(40, 14, []), { clouds: [[10.5, 4]] });
      const { w, p } = mk(L);
      ok(w.clouds.length === 0, '3.6 the world ignores a stray clouds entry');
      p.x = 10.5; p.y = 3.5; p.vy = 3; p.grounded = false; p.qi = 0; p.support = null;
      ok(!has(secs(w, 0.4), 'cloud') && !has(w.drain(), 'refill'), '3.6 and nothing refills there');
    }
  }

  // ================================================================ soak: random hands on every isle must never throw or go NaN
  G('upgrade soak');
  {
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    let bad = 0, events = new Set();
    for (const [li] of IS.ISLES.entries()) {
      const w = new World(); w.load(li);
      for (let i = 0; i < 3; i++) w.addPlayer('p' + i);
      w.drain();
      try {
        for (let t = 0; t < 900; t++) {
          for (let i = 0; i < 3; i++) {
            const id = 'p' + i;
            w.setInput(id, rnd() * 2 - 1, rnd() < 0.5);
            if (rnd() < 0.05) w.press(id, 'jump');
            if (rnd() < 0.04) w.press(id, 'grab');
            if (rnd() < 0.004) w.write(id, w.writable()[0]);
          }
          w.step(DT);
          for (const e of w.drain()) events.add(e.t);
          if (t % 100 === 0) {
            for (const p of w.players.values()) if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite)) bad++;
            for (const k of w.stones) if (![k.x, k.y].every(Number.isFinite)) bad++;
          }
        }
        const B = new World(); B.restore(JSON.parse(JSON.stringify(w.snapshot())));
        if (canon(B.snapshot()) !== canon(w.snapshot())) bad++;
      } catch (e) { bad++; console.log('  soak threw on ' + IS.ISLES[li].id + ': ' + e.message); }
    }
    ok(bad === 0, 'random play by three players on all ' + IS.ISLES.length + ' isles: no exception, no NaN, and each end state survives a snapshot');
    ok(['react.start', 'react.done'].every(t => events.has(t)), 'the soak did reach deliveries (events seen: ' + [...events].filter(t => /react|slide|build|lift|gust|collateral/.test(t)).join(' ') + ')');
  }

  // ================================================================ crew
  G('upgrade crew');
  {
    // two players: one delivers while the other stands at the wall's foot; the snapshots match; a friend on a burning trunk falls and is safe
    const L = iso(grid(44, 16, [['C', 20, 2, 4], ['#', 21, 2, 4, 23], ['F', 8, 2, 4]]), { stones: [['水', 11.5]] });
    const A = new World([L]); A.load(0);
    A.addPlayer('a'); A.addPlayer('b'); A.drain();
    const pa = A.players.get('a'), pb = A.players.get('b');
    pb.x = 9.4; pb.y = 2;
    const k = lay(A, '水', 10.2);
    A.deliver(k, 'set', 'a');
    secs(A, 0.3);
    const B = new World([L]); B.restore(JSON.parse(JSON.stringify(A.snapshot())));
    ok(canon(A.snapshot()) === canon(B.snapshot()) && B.reacts.length === 1, '3.8 a restored phone shows the same reaction as the server');
    let same = true;
    for (let i = 0; i < 90; i++) { A.step(DT); B.step(DT); A.drain(); B.drain(); if (canon(A.snapshot({ cells: true })) !== canon(B.snapshot({ cells: true }))) same = false; }
    ok(same, '3.8 both worlds step on identically through the reaction');
    // built and lift arrays in a snapshot
    const S = new World([L]); S.load(0); S.addPlayer('a'); S.drain();
    const g = lay(S, '林', 19.5); S.deliver(g, 'set', 'a');
    const c = lay(S, '云', 4.5); const sp = S.players.get('a'); sp.x = 4.5; sp.y = 2.9; sp.grounded = true; sp.support = c;
    const wd = lay(S, '风', 30.5); S.deliver(wd, 'set', 'a');
    secs(S, 0.5);
    const snap = JSON.parse(JSON.stringify(S.snapshot()));
    ok(snap.built.length === 1 && snap.lift.length === 1 && snap.gust.length === 1 && Array.isArray(snap.reacts), '3.8 the snapshot carries built[], lift[], gust[] and reacts[]');
    const R = new World([L]); R.restore(snap);
    ok(canon(R.snapshot()) === canon(S.snapshot()) && R.built.length === 1 && R.stones.find(k2 => k2.lift), '3.8 a restored world rebuilds all of them');
    // grid rows travel with the new characters
    ok(R.cells.map(r => r.join('')).join() === S.cells.map(r => r.join('')).join() && S.cells.some(r => r.includes('w')), '3.8 the grid rows carry the built wood');
    // a friend standing on a trunk that burns falls and returns to safe ground (no death)
    const T = new World([L]); T.load(0); const q = T.addPlayer('q'); T.drain();
    const tk = lay(T, '林', 19.5); T.deliver(tk, 'set', 'q');
    q.x = 19.5; q.y = 5; q.grounded = false; q.vy = 0;                      // above the top ledge
    secs(T, 0.5);
    const f = lay(T, '火', 17.0); T.deliver(f, 'set', 'q');
    const e = secs(T, 4);
    ok(T.built.length === 0 && q.y < 4 && q.grounded && !has(e, 'splash'), '3.8 whoever stood on a burning trunk falls to the ground and stands there (y ' + q.y.toFixed(2) + ')');
  }
}

// ---------- alone ----------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let pass = 0, fail = 0, group = '';
  const ok = (c, what) => { if (c) pass++; else { fail++; console.log('  FAIL [' + group + '] ' + what); } };
  upgradeTests({ ok, G: g => { group = g; } });
  console.log(fail ? `UPGRADE TESTS: ${pass} passed, ${fail} FAILED` : `ALL ${pass} UPGRADE TESTS PASSED`);
  process.exit(fail ? 1 : 0);
}
