// Level loading and checking. Task T02. Contract: docs/SPEC.md section 4.

import { overlaps as hit, overlapX } from './geom.js';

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
  if (!isInt(data.width) || !isInt(data.height) || data.width <= 0 || data.height <= 0) {
    throw new LevelError('level width and height must be positive integers');
  }
  if (data.spawns.length < max) throw new LevelError('too few spawn points for maxCharacters');
  for (const s of data.spawns) {
    if (typeof s !== 'object' || s === null || !isInt(s.x) || !isInt(s.y)) throw new LevelError('spawn has a non-integer position');
  }
}

function isInt(v) {
  return Number.isInteger(v);
}

/** Integer position and positive integer size; boxes also need an integer weight of 1 or more. */
function requireFields(obj, id, isBox) {
  for (const f of ['x', 'y', 'w', 'h']) {
    if (!isInt(obj[f])) throw new LevelError(`${id} has a non-integer size or position`);
  }
  if (obj.w <= 0 || obj.h <= 0) throw new LevelError(`${id} has zero or negative width or height`);
  if (isBox && (!isInt(obj.weight) || obj.weight < 1)) throw new LevelError(`${id} box weight below 1`);
}

/** A platform's endpoints must be {x,y} objects and its plates a list, before anything reads them. */
function requirePlatformShape(p) {
  for (const key of ['from', 'to']) {
    if (typeof p[key] !== 'object' || p[key] === null) throw new LevelError(`${p.id} is missing its ${key} point`);
  }
  if (!Array.isArray(p.plates)) throw new LevelError(`${p.id} plates must be a list`);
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
      if (typeof obj !== 'object' || obj === null) throw new LevelError(`level ${key} has an entry that is not an object`);
      const id = obj.id;
      if (typeof id !== 'string' || RESERVED.test(id)) throw new LevelError(`id ${id} is reserved for characters`);
      if (seen.has(id)) throw new LevelError(`duplicate id ${id}`);
      seen.add(id);
    }
  }

  // integer + size checks, per object.
  for (const key of ['solids', 'boxes', 'plates']) {
    for (const obj of level[key]) requireFields(obj, obj.id, key === 'boxes');
  }
  for (const p of level.platforms) {
    requirePlatformShape(p);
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

  checkP3Fields(level, fixedAtFrom);
  return level;
}

/** SPEC 14.1: optional bottom, key and door. Nothing is added when they are missing. */
function checkP3Fields(level, fixedAtFrom) {
  if (level.bottom !== undefined && level.bottom !== 'ground' && level.bottom !== 'open') {
    throw new LevelError('bottom must be "ground" or "open"');
  }
  for (const [name, other] of [['key', 'door'], ['door', 'key']]) {
    if (level[name] !== undefined && level[other] === undefined) throw new LevelError(`${other} is missing (key and door come together)`);
  }
  for (const name of ['key', 'door']) {
    const r = level[name];
    if (r === undefined) continue;
    if (typeof r !== 'object' || r === null) throw new LevelError(`${name} must be an object`);
    for (const f of ['x', 'y', 'w', 'h']) if (!isInt(r[f])) throw new LevelError(`${name} has a non-integer size or position`);
    if (r.w <= 0 || r.h <= 0) throw new LevelError(`${name} has zero or negative width or height`);
    requireInside(r, name, level.width, level.height);
    for (const f of fixedAtFrom) if (hit(r, f)) throw new LevelError(`${name} overlaps a solid or platform`);
  }
  if (level.bottom !== 'open') return;
  for (const s of level.spawns) {
    const below = level.solids.some((f) => overlapX(spawnRect(s), f) > 0 && f.y >= s.y + 100);
    if (!below) throw new LevelError('spawn has no solid below it (open bottom)');
  }
}

function spawnRect(s) {
  return { x: s.x, y: s.y, w: 100, h: 100 };
}

function requireInside(r, id, width, height) {
  if (r.x < 0 || r.y < 0 || r.x + r.w > width || r.y + r.h > height) {
    throw new LevelError(`${id} is outside the world`);
  }
}
