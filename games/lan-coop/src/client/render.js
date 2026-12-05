// Draws one snapshot on a 2D canvas. Task T07. Contract: docs/SPEC.md section 8.

import { RENDER_SCALE } from '../shared/constants.js';

export const CHAR_COLORS = ['#e4572e', '#2e86ab', '#f2b134', '#3bb273'];
const BG = '#1b1d23';
const SOLID_FILL = '#4a4a52';
const PLAT_FILL = '#6c6c74';
const PLATE_OFF = '#8a8a92';
const PLATE_ON = '#d14d3a';
const BOX_FILL = '#b08a5e';
const BOX_TEXT = '#1b1d23';  // dark on the light box, so the weight can be read
const DOOR_FILL = '#3d6b4f';
const KEY_FILL = '#ffd23f';
const FINISH_TEXT = '#ffffff';
const YOU_MARK = '#ffffff'; // one colour for the YOU outline and label, never a character colour

/** Scale a rect {x,y,w,h} into [x,y,w,h] pixels. */
function px(r) {
  return [r.x * RENDER_SCALE, r.y * RENDER_SCALE, r.w * RENDER_SCALE, r.h * RENDER_SCALE];
}

function charColor(id) {
  const n = Number(String(id).slice(1));
  return CHAR_COLORS[(n - 1 + CHAR_COLORS.length) % CHAR_COLORS.length];
}

/** The key: at home, or centred above its carrier when that character is on the field. */
function keyRect(state) {
  const k = state.key;
  const c = k.carrier ? state.chars.find((ch) => ch.id === k.carrier) : null;
  if (!c) return k;
  return { x: c.x + Math.floor((c.w - k.w) / 2), y: c.y - k.h, w: k.w, h: k.h };
}

function drawKey(ctx, state) {
  if (!state.key) return;
  ctx.fillStyle = KEY_FILL;
  ctx.fillRect(...px(keyRect(state)));
}

function drawFinished(ctx, level) {
  ctx.fillStyle = FINISH_TEXT;
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Level complete', level.width * RENDER_SCALE / 2, level.height * RENDER_SCALE / 2);
}

export function render(ctx, level, state, options = {}) {
  const S = RENDER_SCALE;
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, level.width * S, level.height * S);

  for (const s of level.solids) {
    ctx.fillStyle = SOLID_FILL;
    ctx.fillRect(...px(s));
  }
  for (const p of state.platforms) {
    ctx.fillStyle = PLAT_FILL;
    ctx.fillRect(...px(p));
  }
  for (const p of state.plates) {
    ctx.fillStyle = p.pressed ? PLATE_ON : PLATE_OFF;
    ctx.fillRect(...px(p));
  }
  if (level.door) {
    ctx.fillStyle = DOOR_FILL;
    ctx.fillRect(...px(level.door));
  }
  for (const b of state.boxes) {
    ctx.fillStyle = BOX_FILL;
    ctx.fillRect(...px(b));
    if (b.weight > 1) {
      ctx.fillStyle = BOX_TEXT;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.weight), (b.x + b.w / 2) * S, (b.y + b.h / 2) * S);
    }
  }
  for (const c of state.chars) {
    ctx.fillStyle = charColor(c.id);
    ctx.fillRect(...px(c));
  }
  drawKey(ctx, state);

  if (options.you) {
    for (const c of state.chars) {
      if (c.id !== options.you) continue;
      const [x, y, w, h] = px(c);
      ctx.strokeStyle = YOU_MARK;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = YOU_MARK;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('YOU', x + w / 2, y - 4);
    }
  }

  if (state.finished === true) drawFinished(ctx, level);
}
