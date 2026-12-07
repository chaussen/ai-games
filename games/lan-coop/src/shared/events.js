// Level events: returns (step 1b, T27) and step 6b: falls (T26); key (T28); finish (T29).
// Contract: docs/SPEC.md sections 6.1, 14.3, 14.4 and 15.

import { FALL_RETURN_TICKS, BOX_RETURN_TICKS, CHAR_W, CHAR_H } from './constants.js';
import { overlaps } from './geom.js';
import { sortChars, freshChar, freshBox, placeTaken, placeAtTop } from './world.js';

/** Does this body touch the bottom edge of the world? */
function atBottom(world, body) {
  return body.y + body.h === world.level.height;
}

/** Move every body of one list that touches the bottom edge into `out`, in list order. */
function takeFrom(world, list, kind, wait) {
  const kept = [];
  for (const body of list) {
    if (atBottom(world, body)) world.out.push({ id: body.id, kind, back: world.tick + wait, x: body.x });
    else kept.push(body);
  }
  return kept;
}

/**
 * SPEC 14.3: with an open bottom, every body with y + h === level.height falls out:
 * characters first in list order, then boxes in list order. Returns true if anything fell.
 */
export function takeFallen(world) {
  if (world.level.bottom !== 'open') return false;
  const before = world.out.length;
  world.chars = takeFrom(world, world.chars, 'char', FALL_RETURN_TICKS);
  world.boxes = takeFrom(world, world.boxes, 'box', BOX_RETURN_TICKS);
  return world.out.length > before;
}

/** SPEC 14.4 char: back at the top of the column it fell down, still falling, or false while that place is taken. */
function returnChar(world, entry) {
  const spot = placeAtTop(world, entry.x, CHAR_W, CHAR_H);
  if (!spot) return false;
  world.chars.push(freshChar(entry.id, spot.x, spot.y));
  sortChars(world.chars);
  return true;
}

/** SPEC 14.4 box: back at its own level rect only if that rect overlaps nothing; never elsewhere. */
function returnBox(world, id) {
  const levelBoxes = world.level.boxes;
  const home = levelBoxes.find((b) => b.id === id);
  if (placeTaken(world, home)) return false;
  world.boxes.push(freshBox(home));
  const order = (b) => levelBoxes.findIndex((l) => l.id === b.id);
  world.boxes.sort((a, b) => order(a) - order(b));
  return true;
}

/** Step 1b (SPEC 14.4): every `out` entry whose time has come, in list order, comes back if it has room. */
export function bringBack(world) {
  if (world.out.length === 0) return;
  const waiting = [];
  for (const entry of world.out) {
    const due = entry.back <= world.tick;
    const back = due && (entry.kind === 'char' ? returnChar(world, entry) : returnBox(world, entry.id));
    if (!back) waiting.push(entry);
  }
  world.out = waiting;
}

/** Step 6b, after falls (SPEC 15.1): drop a key whose carrier is gone, else the lowest-id overlapping character takes it. */
export function updateKey(world) {
  const key = world.key;
  if (!key) return;
  if (key.carrier !== null && !world.chars.some((c) => c.id === key.carrier)) key.carrier = null;
  if (key.carrier !== null) return;
  const taker = world.chars.find((c) => overlaps(c, key));
  if (taker) key.carrier = taker.id;
}

/** Step 6b, last (SPEC 15.2): once finished it stays; else finished = tick when the key is carried, nobody is out and everyone is at the door. */
export function updateFinish(world) {
  if (world.finished !== false) return;
  if (!world.key || world.key.carrier === null) return;
  if (world.out.some((o) => o.kind === 'char')) return;
  const door = world.level.door;
  if (world.chars.every((c) => overlaps(c, door))) world.finished = world.tick;
}
