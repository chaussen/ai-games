// Level loading and checking. Task T02. Contract: docs/SPEC.md section 4.

export class LevelError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LevelError';
  }
}

const LISTS = ['spawns', 'solids', 'boxes', 'plates', 'platforms'];
const RESERVED = /^c\d+$/;

/** Shape checks that concern the level as a whole. */
function requireShape(data) {
  if (typeof data !== 'object' || data === null) throw new LevelError('level must be an object');
  for (const key of LISTS) {
    if (!Array.isArray(data[key])) throw new LevelError(`level ${key} list is missing or not an array`);
  }
  const min = data.minCharacters;
  const max = data.maxCharacters;
  if (!isInt(min) || !isInt(max) || min < 1) throw new LevelError('minCharacters below 1');
  if (min > max) throw new LevelError('minCharacters above maxCharacters');
  if (data.spawns.length < max) throw new LevelError('too few spawn points for maxCharacters');
}

function isInt(v) {
  return Number.isInteger(v);
}

/** Per-object numeric checks. `kind` selects which fields must be integers and positive sizes. */
function requireFields(obj, id, sizes, weights, speeds) {
  const intFields = ['x', 'y', 'w', 'h'];
  if (sizes) intFields.push('w', 'h');
  for (const f of ['x', 'y', 'w', 'h']) {
    if (!isInt(obj[f])) throw new LevelError(`${id} has a non-integer size or position`);
  }
  if (obj.w <= 0 || obj.h <= 0) throw new LevelError(`${id} has zero or negative width or height`);
  if (weights && (!isInt(obj.weight) || obj.weight < 1)) throw new LevelError(`${id} box weight below 1`);
  if (speeds && !isInt(obj.speed)) throw new LevelError(`${id} has a non-integer speed`);
}

/** The platform endpoint rectangle for `key` ("from" or "to"). */
function platAt(p, key) {
  return { x: p[key].x, y: p[key].y, w: p.w, h: p.h };
}

export function parseLevel(data) {
  requireShape(data);
  const level = structuredClone(data);

  // ids must be unique across solids/boxes/plates/platforms and not reserved.
  const seen = new Set();
  for (const key of ['solids', 'boxes', 'plates', 'platforms']) {
    for (const obj of level[key]) {
      const id = obj.id;
      if (typeof id !== 'string' || RESERVED.test(id)) throw new LevelError(`id ${id} is reserved for characters`);
      if (seen.has(id)) throw new LevelError(`duplicate id ${id}`);
      seen.add(id);
    }
  }

  // integer + size checks, per object.
  for (const key of ['solids', 'boxes', 'plates']) {
    for (const obj of level[key]) requireFields(obj, obj.id, true, key === 'boxes', false);
  }
  for (const p of level.platforms) {
    if (!isInt(p.w) || !isInt(p.h) || p.w <= 0 || p.h <= 0) throw new LevelError(`${p.id} platform bad size`);
    if (!isInt(p.from.x) || !isInt(p.from.y) || !isInt(p.to.x) || !isInt(p.to.y)) {
      throw new LevelError(`${p.id} has a non-integer endpoint`);
    }
    if (!isInt(p.speed)) throw new LevelError(`${p.id} has a non-integer speed`);
  }

  // within the world bounds.
  for (const key of ['solids', 'boxes', 'plates']) {
    for (const obj of level[key]) requireInside(obj, obj.id, level.width, level.height);
  }
  for (const p of level.platforms) {
    requireInside(platAt(p, 'from'), p.id, level.width, level.height);
    requireInside(platAt(p, 'to'), p.id, level.width, level.height);
  }
  for (const s of level.spawns) {
    requireInside({ x: s.x, y: s.y, w: 100, h: 100 }, 'spawn', level.width, level.height);
  }

  // platform movement rules.
  for (const p of level.platforms) {
    const dx = p.from.x !== p.to.x;
    const dy = p.from.y !== p.to.y;
    if (!dx && !dy) throw new LevelError(`${p.id} from equals to`);
    if (dx && dy) throw new LevelError(`${p.id} moves on both axes`);
    if (p.speed < 1 || p.speed > 30) throw new LevelError(`${p.id} speed not in 1..30`);
    for (const plateId of p.plates) {
      if (!level.plates.some((pl) => pl.id === plateId)) throw new LevelError(`unknown plate id ${plateId}`);
    }
  }

  // overlap checks.
  const fixedAtFrom = [...level.solids, ...level.platforms.map((p) => platAt(p, 'from'))];
  for (let i = 0; i < level.boxes.length; i++) {
    const b = level.boxes[i];
    for (const s of level.solids) if (hit(b, s)) throw new LevelError(`box ${b.id} overlaps a solid`);
    for (let j = 0; j < level.boxes.length; j++) {
      if (i !== j && hit(b, level.boxes[j])) throw new LevelError(`box ${b.id} overlaps box ${level.boxes[j].id}`);
    }
    for (const p of level.platforms) if (hit(b, platAt(p, 'from'))) throw new LevelError(`box ${b.id} overlaps a platform`);
  }
  for (const s of level.spawns) {
    const r = { x: s.x, y: s.y, w: 100, h: 100 };
    for (const f of fixedAtFrom) if (hit(r, f)) throw new LevelError('spawn overlaps a solid or platform');
    for (const b of level.boxes) if (hit(r, b)) throw new LevelError('spawn overlaps a box');
  }
  for (const p of level.platforms) {
    for (const s of level.solids) if (hit(platAt(p, 'from'), s)) throw new LevelError(`platform ${p.id} overlaps a solid`);
  }

  return level;
}

function requireInside(r, id, width, height) {
  if (r.x < 0 || r.y < 0 || r.x + r.w > width || r.y + r.h > height) {
    throw new LevelError(`${id} is outside the world`);
  }
}

function hit(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
